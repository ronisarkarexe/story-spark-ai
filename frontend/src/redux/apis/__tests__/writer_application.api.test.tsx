import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import baseApi from "../../base_api/base.api";
import "../user.api";
import "../writer_application.api";
import { useGetProfileInfoQuery } from "../user.api";
import { WriterApplicationForm } from "../../../components/dashboard/profile/writer_application.form";

const mockProfileState = vi.hoisted(() => ({
  profileRequests: 0,
  isApplyForWriter: false,
}));

vi.mock("../../../helpers/axios/axios.base.query", () => ({
  default: () => async ({ url, method }: { url: string; method?: string }) => {
    if (url === "/user/profile") {
      mockProfileState.profileRequests += 1;
      return {
        data: {
          data: {
            _id: "user-1",
            email: "writer@example.com",
            name: "Test Writer",
            role: "user",
            status: "active",
            subscriptionType: "free",
            postsCount: 0,
            followers: [],
            following: [],
            requestsThisMonth: 0,
            lastRequestDate: null,
            posts: [],
            isApplyForWriter: mockProfileState.isApplyForWriter,
            createdAt: "2024-01-01T00:00:00.000Z",
            updatedAt: "2024-01-01T00:00:00.000Z",
            profile: { social: {} },
          },
        },
      };
    }

    if (url === "/writer-applications" && method === "POST") {
      mockProfileState.isApplyForWriter = true;
      return { data: { message: "Application submitted" } };
    }

    return { data: {} };
  },
}));

const ProfileApplication = () => {
  const { data } = useGetProfileInfoQuery();
  return data ? <WriterApplicationForm user={data} /> : null;
};

describe("writer application profile cache", () => {
  afterEach(() => {
    cleanup();
    mockProfileState.profileRequests = 0;
    mockProfileState.isApplyForWriter = false;
  });

  it("refreshes the profile after a successful submission and shows the pending-review state", async () => {
    const store = configureStore({
      reducer: { [baseApi.reducerPath]: baseApi.reducer },
      middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().concat(baseApi.middleware),
    });
    const router = createMemoryRouter([
      {
        path: "/",
        element: (
          <Provider store={store}>
            <ProfileApplication />
          </Provider>
        ),
      },
    ]);

    render(<RouterProvider router={router} />);

    fireEvent.change(await screen.findByLabelText(/portfolio \/ website url/i), {
      target: { value: "https://example.com" },
    });
    fireEvent.change(screen.getByLabelText(/why do you want to write/i), {
      target: { value: "I want to share my stories." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit Application" }));

    await waitFor(() => {
      expect(mockProfileState.profileRequests).toBe(2);
      expect(screen.getByRole("heading", { name: "Application Under Review" })).toBeTruthy();
    });
    expect(screen.queryByRole("button", { name: "Submit Application" })).toBeNull();

    store.dispatch(baseApi.util.resetApiState());
  });
});
