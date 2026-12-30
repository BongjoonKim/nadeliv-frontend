import { useCallback, useEffect, useRef, useState } from "react";
import { hasGoogleMapsKey, loadGooglePlaces } from "../utils/googleMaps";
import { DestinationPlace } from "../types/travel/travelTypes";

/** 자동완성 후보 한 줄 */
export interface GooglePlaceSuggestion {
  placeId: string;
  mainText: string;
  secondaryText: string;
  /** Google SDK 의 PlacePrediction — 선택 시 상세 조회에 사용 */
  prediction: any;
}

const DEBOUNCE_MS = 250;
const MIN_INPUT_LENGTH = 2;

/**
 * Google Places 자동완성 (Places API (New) — AutocompleteSuggestion).
 * input 이 바뀌면 디바운스 후 후보를 가져온다. enabled=false 면 조회하지 않는다.
 * 세션 토큰은 "입력 시작 → 후보 선택" 한 묶음마다 새로 만들어 과금을 세션 단위로 묶는다.
 */
export function useGooglePlaceAutocomplete(input: string, enabled: boolean) {
  const [suggestions, setSuggestions] = useState<GooglePlaceSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  // 키 거부·네트워크 차단 등으로 쓸 수 없게 되면 false → 자유 입력으로 폴백
  const [isAvailable, setIsAvailable] = useState(hasGoogleMapsKey);
  const sessionTokenRef = useRef<any>(null);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    const query = input.trim();
    if (!enabled || !isAvailable || query.length < MIN_INPUT_LENGTH) {
      requestSeqRef.current += 1; // 진행 중이던 응답 무시
      setSuggestions([]);
      setIsLoading(false);
      return;
    }

    const seq = ++requestSeqRef.current;
    setIsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const places = await loadGooglePlaces();
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new places.AutocompleteSessionToken();
        }
        const { suggestions: raw } =
          await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: query,
            sessionToken: sessionTokenRef.current,
          });
        if (seq !== requestSeqRef.current) return;
        setSuggestions(
          (raw || [])
            .filter((s: any) => s.placePrediction)
            .map((s: any) => ({
              placeId: s.placePrediction.placeId,
              mainText:
                s.placePrediction.mainText?.text ||
                s.placePrediction.text?.text ||
                "",
              secondaryText: s.placePrediction.secondaryText?.text || "",
              prediction: s.placePrediction,
            }))
        );
      } catch (error) {
        if (seq !== requestSeqRef.current) return;
        console.error("Google place autocomplete failed:", error);
        setSuggestions([]);
        setIsAvailable(false);
      } finally {
        if (seq === requestSeqRef.current) setIsLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [input, enabled, isAvailable]);

  /** 후보를 선택했을 때 이름·주소·좌표를 조회한다. 조회에 실패해도 placeId·이름은 돌려준다. */
  const resolvePlace = useCallback(
    async (suggestion: GooglePlaceSuggestion): Promise<DestinationPlace> => {
      const fallback: DestinationPlace = {
        placeId: suggestion.placeId,
        name: suggestion.mainText,
        address: suggestion.secondaryText || undefined,
      };
      try {
        const place = suggestion.prediction.toPlace();
        await place.fetchFields({
          fields: ["displayName", "formattedAddress", "location"],
        });
        return {
          placeId: place.id || suggestion.placeId,
          name: place.displayName || suggestion.mainText,
          address: place.formattedAddress || fallback.address,
          lat: place.location?.lat(),
          lng: place.location?.lng(),
        };
      } catch (error) {
        console.error("Google place details failed:", error);
        return fallback;
      } finally {
        // 상세 조회로 세션이 끝난다 — 다음 입력은 새 세션
        sessionTokenRef.current = null;
      }
    },
    []
  );

  return { suggestions, isLoading, isAvailable, resolvePlace };
}
