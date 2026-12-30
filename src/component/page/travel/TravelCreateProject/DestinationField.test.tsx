import { useState } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import DestinationField from "./DestinationField";
import { DestinationPlace } from "../../../../types/travel/travelTypes";

// Google SDK 대신 가짜 Places 라이브러리를 주입한다
const mockFetchSuggestions = jest.fn();
jest.mock("../../../../utils/googleMaps", () => ({
  hasGoogleMapsKey: true,
  loadGooglePlaces: () =>
    Promise.resolve({
      AutocompleteSessionToken: function () {},
      AutocompleteSuggestion: { fetchAutocompleteSuggestions: mockFetchSuggestions },
    }),
  buildGoogleMapsUrl: (name: string, placeId?: string) => `maps:${name}:${placeId}`,
  buildGoogleMapsEmbedUrl: (placeId: string) => `embed:${placeId}`,
}));

const prediction = {
  placeId: "place-gyeongju",
  mainText: { text: "Gyeongju" },
  secondaryText: { text: "Gyeongsangbuk-do, South Korea" },
  toPlace: () => ({
    id: "place-gyeongju",
    displayName: "Gyeongju",
    formattedAddress: "Gyeongju-si, Gyeongsangbuk-do, South Korea",
    location: { lat: () => 35.8562, lng: () => 129.2247 },
    fetchFields: jest.fn().mockResolvedValue(undefined),
  }),
};

let latest: { value: string; place?: DestinationPlace };

function Harness() {
  const [state, setState] = useState<{ value: string; place?: DestinationPlace }>({
    value: "",
  });
  latest = state;
  return (
    <DestinationField
      value={state.value}
      place={state.place}
      onChange={(value, place) => setState({ value, place })}
    />
  );
}

beforeEach(() => {
  jest.useFakeTimers();
  mockFetchSuggestions.mockReset();
  mockFetchSuggestions.mockResolvedValue({
    suggestions: [{ placePrediction: prediction }],
  });
});

afterEach(() => {
  jest.useRealTimers();
});

async function typeAndWait(text: string) {
  const input = screen.getByRole("combobox");
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: text } });
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
  return input;
}

test("후보를 고르면 이름·placeId·좌표가 채워지고 Google 지도에 연결된다", async () => {
  render(<Harness />);
  const input = await typeAndWait("gyeong");

  await screen.findByRole("option", { name: /Gyeongju/ });
  fireEvent.keyDown(input, { key: "Enter" });

  await waitFor(() => expect(latest.place?.placeId).toBe("place-gyeongju"));
  expect(latest.value).toBe("Gyeongju");
  expect(latest.place).toMatchObject({ lat: 35.8562, lng: 129.2247 });
  expect(screen.getByRole("link", { name: /Open in Google Maps/ })).toHaveAttribute(
    "href",
    "maps:Gyeongju:place-gyeongju"
  );
  expect(screen.getByTitle("Map of Gyeongju")).toHaveAttribute("src", "embed:place-gyeongju");
  expect(screen.queryByRole("option")).toBeNull();
});

test("선택 후 텍스트를 고치면 위치 연결이 풀린다", async () => {
  render(<Harness />);
  const input = await typeAndWait("gyeong");
  fireEvent.mouseDown(await screen.findByRole("option", { name: /Gyeongju/ }));
  await waitFor(() => expect(latest.place).toBeDefined());

  fireEvent.change(input, { target: { value: "Gyeongju trip" } });
  expect(latest.place).toBeUndefined();
  expect(screen.queryByRole("link", { name: /Open in Google Maps/ })).toBeNull();
});

test("자동완성이 실패하면 자유 입력으로 남는다", async () => {
  mockFetchSuggestions.mockRejectedValue(new Error("denied"));
  jest.spyOn(console, "error").mockImplementation(() => {});
  render(<Harness />);
  await typeAndWait("somewhere");

  expect(screen.queryByRole("option")).toBeNull();
  expect(latest).toEqual({ value: "somewhere", place: undefined });
});
