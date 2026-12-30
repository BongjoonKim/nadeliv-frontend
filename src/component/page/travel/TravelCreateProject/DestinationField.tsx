import { useId, useState } from "react";
import styled from "styled-components";
import { ExternalLink, MapPin } from "lucide-react";
import { useGooglePlaceAutocomplete } from "../../../../hooks/useGooglePlaceAutocomplete";
import {
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsUrl,
} from "../../../../utils/googleMaps";
import { DestinationPlace } from "../../../../types/travel/travelTypes";
import { homeTokens } from "../../MainPage/MainBody/homeTokens";

export interface DestinationFieldProps {
  value: string;
  place?: DestinationPlace;
  /** 텍스트를 직접 고치면 place 는 undefined 로 넘어온다 (선택한 위치와 더는 일치하지 않으므로) */
  onChange: (value: string, place?: DestinationPlace) => void;
}

/**
 * 목적지 입력 — Google Places 자동완성으로 후보를 고르면 Google 지도 위치(placeId·좌표)에 연결된다.
 * 후보를 고르지 않으면 지금까지처럼 자유 텍스트로 저장된다.
 * (부모 StyledTravelCreateProject 의 .form-group/.form-label/.form-input 스타일을 그대로 쓴다)
 */
function DestinationField({ value, place, onChange }: DestinationFieldProps) {
  const listId = useId();
  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isResolving, setIsResolving] = useState(false);

  const { suggestions, isLoading, resolvePlace } = useGooglePlaceAutocomplete(
    value,
    isFocused && !place
  );
  const isOpen = isFocused && !place && suggestions.length > 0;

  const handleSelect = async (index: number) => {
    const suggestion = suggestions[index];
    if (!suggestion || isResolving) return;
    setIsResolving(true);
    try {
      const resolved = await resolvePlace(suggestion);
      onChange(resolved.name, resolved);
    } finally {
      setIsResolving(false);
      setActiveIndex(-1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // 한글 조합 중 Enter 는 글자 확정용 — 후보 선택으로 처리하지 않는다
    if (!isOpen || e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      // 목록이 열려 있으면 Enter 는 폼 제출이 아니라 후보 선택
      e.preventDefault();
      handleSelect(activeIndex >= 0 ? activeIndex : 0);
    } else if (e.key === "Escape") {
      setIsFocused(false);
    }
  };

  const embedUrl = place ? buildGoogleMapsEmbedUrl(place.placeId) : null;

  return (
    <StyledDestinationField className="form-group">
      <label className="form-label" htmlFor={`${listId}-input`}>
        <MapPin size={14} />
        Destination
      </label>
      <div className="destination-input-wrap">
        <input
          id={`${listId}-input`}
          type="text"
          name="destination"
          className="form-input"
          placeholder="e.g. Gyeongju, Busan, Jeju"
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            isOpen && activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined
          }
          value={value}
          onChange={(e) => {
            setActiveIndex(-1);
            onChange(e.target.value, undefined);
          }}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onKeyDown={handleKeyDown}
        />
        {(isLoading || isResolving) && <span className="destination-spinner" />}

        {isOpen && (
          <ul id={listId} className="destination-list" role="listbox">
            {suggestions.map((s, index) => (
              <li
                key={s.placeId}
                id={`${listId}-opt-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                className={`destination-option ${index === activeIndex ? "active" : ""}`}
                // mousedown 에서 처리 — click 을 기다리면 input blur 로 목록이 먼저 닫힌다
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(index);
                }}
                onMouseEnter={() => setActiveIndex(index)}
              >
                <MapPin size={15} />
                <span className="destination-option-text">
                  <span className="destination-option-main">{s.mainText}</span>
                  {s.secondaryText && (
                    <span className="destination-option-sub">{s.secondaryText}</span>
                  )}
                </span>
              </li>
            ))}
            <li className="destination-attribution" aria-hidden="true">
              Powered by Google
            </li>
          </ul>
        )}
      </div>

      {place && (
        <div className="destination-place">
          {embedUrl && (
            <iframe
              className="destination-map"
              title={`Map of ${place.name}`}
              src={embedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          )}
          <div className="destination-place-info">
            <span className="destination-place-address">
              {place.address || place.name}
            </span>
            <a
              className="destination-place-link"
              href={buildGoogleMapsUrl(place.name, place.placeId)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open in Google Maps
              <ExternalLink size={13} />
            </a>
          </div>
        </div>
      )}
    </StyledDestinationField>
  );
}

export default DestinationField;

const { color, radius } = homeTokens;

const StyledDestinationField = styled.div`
  .destination-input-wrap {
    position: relative;
    display: flex;
    flex-direction: column;
  }

  .destination-spinner {
    position: absolute;
    right: 14px;
    top: 50%;
    width: 16px;
    height: 16px;
    margin-top: -8px;
    border: 2px solid ${color.border2};
    border-top-color: ${color.accent};
    border-radius: 50%;
    animation: destination-spin 0.6s linear infinite;
  }

  @keyframes destination-spin {
    to {
      transform: rotate(360deg);
    }
  }

  .destination-list {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    right: 0;
    z-index: 20;
    margin: 0;
    padding: 6px;
    list-style: none;
    background: ${color.surface3};
    border: 1px solid ${color.border2};
    border-radius: ${radius.lg};
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
    max-height: 320px;
    overflow-y: auto;
  }

  .destination-option {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 10px 12px;
    border-radius: ${radius.md};
    color: ${color.textMuted};
    cursor: pointer;

    svg {
      flex-shrink: 0;
      margin-top: 3px;
    }

    &.active {
      background: ${color.badgeBg};
      color: ${color.accent};
    }
  }

  .destination-option-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .destination-option-main {
    font-size: 14px;
    font-weight: 500;
    color: ${color.text};
  }

  .destination-option-sub {
    font-size: 12px;
    color: ${color.textMuted};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .destination-attribution {
    padding: 6px 12px 2px;
    font-size: 11px;
    text-align: right;
    color: ${color.textFaint};
  }

  .destination-place {
    overflow: hidden;
    border: 1px solid ${color.border};
    border-radius: ${radius.lg};
    background: ${color.surface};
  }

  .destination-map {
    display: block;
    width: 100%;
    height: 200px;
    border: 0;
  }

  .destination-place-info {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 14px;
  }

  .destination-place-address {
    font-size: 13px;
    color: ${color.textSoft};
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .destination-place-link {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex-shrink: 0;
    font-size: 13px;
    font-weight: 500;
    color: ${color.accent};
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }
`;
