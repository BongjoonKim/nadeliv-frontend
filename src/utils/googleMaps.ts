// utils/googleMaps.ts
// Google Maps JavaScript API(Places 라이브러리) 로더 + Google 지도 링크/임베드 URL 생성.
// 키(REACT_APP_GOOGLE_MAPS_API_KEY)는 브라우저 공개 키다 — Google Cloud 콘솔에서
// HTTP 리퍼러(nadeliv.com, localhost:3002)와 사용 API(Maps JavaScript, Places API (New), Maps Embed)로 제한할 것.

declare global {
  interface Window {
    google?: any;
    gm_authFailure?: () => void;
    __nadelivGoogleMapsReady?: () => void;
  }
}

const API_KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY || "";

/** 키가 없으면 자동완성·지도 미리보기를 끄고 자유 입력으로만 동작한다. */
export const hasGoogleMapsKey = API_KEY.length > 0;

let placesPromise: Promise<any> | null = null;
let authFailed = false;

/** Places 라이브러리를 (한 번만) 로드해 돌려준다. 키 없음·로드 실패 시 reject. */
export function loadGooglePlaces(): Promise<any> {
  if (!hasGoogleMapsKey) {
    return Promise.reject(new Error("Google Maps API key is not defined"));
  }
  if (authFailed) {
    return Promise.reject(new Error("Google Maps API key was rejected"));
  }
  if (placesPromise) return placesPromise;

  placesPromise = new Promise<void>((resolve, reject) => {
    if (window.google?.maps?.importLibrary) {
      resolve();
      return;
    }
    // 키가 거부되면(리퍼러 제한·API 미사용 설정 등) Google 이 이 전역 함수를 부른다
    window.gm_authFailure = () => {
      authFailed = true;
      reject(new Error("Google Maps API key was rejected"));
    };
    window.__nadelivGoogleMapsReady = () => resolve();

    const script = document.createElement("script");
    script.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(API_KEY)}` +
      `&v=weekly&loading=async&libraries=places&callback=__nadelivGoogleMapsReady`;
    script.async = true;
    script.onerror = () => {
      script.remove();
      reject(new Error("Failed to load Google Maps script"));
    };
    document.head.appendChild(script);
  })
    .then(() => window.google.maps.importLibrary("places"))
    .catch((error) => {
      // 일시적 실패(네트워크)는 다음 시도에서 다시 로드할 수 있게 한다
      placesPromise = null;
      throw error;
    });

  return placesPromise;
}

/** 목적지를 Google 지도에서 여는 링크. placeId 가 있으면 그 장소로, 없으면 이름 검색으로 연결. */
export function buildGoogleMapsUrl(name: string, placeId?: string): string {
  const params = new URLSearchParams({ api: "1", query: name });
  if (placeId) params.set("query_place_id", placeId);
  return `https://www.google.com/maps/search/?${params.toString()}`;
}

/** 지도 미리보기 iframe 주소 (Maps Embed API). 키가 없으면 null. */
export function buildGoogleMapsEmbedUrl(placeId: string): string | null {
  if (!hasGoogleMapsKey) return null;
  const params = new URLSearchParams({ key: API_KEY, q: `place_id:${placeId}` });
  return `https://www.google.com/maps/embed/v1/place?${params.toString()}`;
}
