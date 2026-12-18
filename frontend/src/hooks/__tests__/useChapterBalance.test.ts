import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import useChapterBalance from "../useChapterBalance";

describe("useChapterBalance", () => {
  it("returns an array of chapter analysis objects", () => {
    const { result } = renderHook(() => useChapterBalance("Chapter 1\none two three"));

    expect(result.current).toEqual([
      { chapter: 1, words: 3, score: 0, status: "Needs Review" },
    ]);
  });

  it("returns an empty array for an empty story", () => {
    const { result } = renderHook(() => useChapterBalance(""));

    expect(result.current).toEqual([]);
  });

  it("splits a story containing multiple chapter markers", () => {
    const story = "Chapter 1\none two\nCHAPTER 2\nthree four five\nChapter 3\nsix";
    const { result } = renderHook(() => useChapterBalance(story));

    expect(result.current).toEqual([
      { chapter: 1, words: 2, score: 0, status: "Needs Review" },
      { chapter: 2, words: 3, score: 0, status: "Needs Review" },
      { chapter: 3, words: 1, score: 0, status: "Needs Review" },
    ]);
  });

  it("calculates scores and statuses from each chapter's word count", () => {
    const story = [
      `Chapter 1\n${"word ".repeat(398)}word`,
      `Chapter 2\n${"word ".repeat(400)}`,
      `Chapter 3\n${"word ".repeat(800)}`,
      `Chapter 4\n${"word ".repeat(1200)}`,
      `Chapter 5\n${"word ".repeat(1201)}`,
    ].join("\n");
    const { result } = renderHook(() => useChapterBalance(story));

    expect(result.current).toEqual([
      { chapter: 1, words: 399, score: 50, status: "Needs Review" },
      { chapter: 2, words: 400, score: 50, status: "Balanced" },
      { chapter: 3, words: 800, score: 100, status: "Balanced" },
      { chapter: 4, words: 1200, score: 100, status: "Balanced" },
      { chapter: 5, words: 1201, score: 100, status: "Needs Review" },
    ]);
  });
});
