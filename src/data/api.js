import { uploadAsset } from "./chatMedia";
import { configureStore, createSlice } from "@reduxjs/toolkit";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import * as SecureStore from "./sessionStorage";
import { baseUrl } from "./apiOrigin";
export { baseUrl };
const session = createSlice({
  name: "session",
  initialState: { token: null, ready: false },
  reducers: {
    set: (state, action) => ({ ready: true, token: action.payload }),
  },
});
const raw = fetchBaseQuery({
  baseUrl,
  prepareHeaders: (headers, { getState }) => {
    const token = getState().session.token;
    if (token) headers.set("Authorization", "Bearer " + token);
    return headers;
  },
});
export const api = createApi({
  baseQuery: async (args, ctx, extra) => {
    const result = await raw(args, ctx, extra);
    if (result.error?.status === 401 && ctx.getState().session.token) {
      await setSession(null);
    }
    return result;
  },
  tagTypes: ["Me", "Requests", "Room", "Nearby", "Reports", "Member"],
  endpoints: (b) => ({
    auth: b.mutation({
      query: ({ mode, ...body }) => ({
        url: "auth/" + mode,
        method: "POST",
        body,
      }),
    }),
    me: b.query({ query: () => "/me", providesTags: ["Me"] }),
    saveProfile: b.mutation({
      query: (body) => ({ url: "/me", method: "PATCH", body }),
      invalidatesTags: ["Me", "Member"],
    }),
    logout: b.mutation({ query: () => ({ url: "/logout", method: "POST" }) }),
    deleteAccount: b.mutation({
      query: (confirm) => ({ url: "/me", method: "DELETE", body: { confirm } }),
    }),
    requests: b.query({
      query: (all) => "/requests?all=" + all,
      providesTags: ["Requests"],
    }),
    createRequest: b.mutation({
      query: (body) => ({ url: "/requests", method: "POST", body }),
      invalidatesTags: ["Requests"],
    }),
    visitRoom: b.mutation({
      query: (room) => ({
        url: "/rooms/" + room + "/presence",
        method: "POST",
      }),
      invalidatesTags: (r, e, id) => (r ? [{ type: "Room", id }] : []),
    }),
    room: b.query({
      query: (id) => "/rooms/" + id,
      keepUnusedDataFor: 0,
      async onCacheEntryAdded(
        id,
        { cacheDataLoaded, cacheEntryRemoved, getState, dispatch },
      ) {
        const controller = new AbortController();
        cacheEntryRemoved.then(() => controller.abort());
        try {
          await cacheDataLoaded;
          while (!controller.signal.aborted) {
            const response = await fetch(
              baseUrl + "/rooms/" + id + "/updates",
              {
                headers: {
                  Authorization: "Bearer " + getState().session.token,
                },
                signal: controller.signal,
              },
            );
            if (!response.ok) break;
            if ((await response.json()).changed)
              dispatch(api.util.invalidateTags([{ type: "Room", id }]));
          }
        } catch {
          /* Periodic refresh also recovers disconnected sessions. */
        }
      },
      providesTags: (r, e, id) => [{ type: "Room", id }],
    }),
    message: b.query({
      query: ({ room, id }) => "/rooms/" + room + "/messages/" + id,
      providesTags: ["Room"],
    }),
    messageContext: b.query({
      query: ({ room, id }) =>
        "/rooms/" + room + "/messages/" + id + "/context",
      providesTags: (r, e, { room }) => [{ type: "Room", id: room }],
      keepUnusedDataFor: 0,
    }),
    unpin: b.mutation({
      query: ({ room, id }) => ({
        url: "/rooms/" + room + "/pin/" + id,
        method: "DELETE",
      }),
      invalidatesTags: (r, e, { room }) => [{ type: "Room", id: room }],
    }),
    pin: b.mutation({
      query: ({ room, id }) => ({
        url: "/rooms/" + room + "/pin",
        method: "POST",
        body: { id },
      }),
      invalidatesTags: ["Room"],
    }),
    send: b.mutation({
      query: ({ room, ...body }) => ({
        url: "/rooms/" + room,
        method: "POST",
        body,
      }),
      invalidatesTags: (r, e, { room }) => [{ type: "Room", id: room }],
    }),
    close: b.mutation({
      query: ({ room, ...body }) => ({
        url: "/rooms/" + room + "/close",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Requests", "Room", "Member"],
    }),
    nearby: b.query({
      query: (radius) => "/nearby?radius=" + (radius || 10),
      providesTags: ["Nearby"],
    }),
    member: b.query({
      query: (id) => "/users/" + id,
      providesTags: ["Member"],
    }),
    block: b.mutation({
      query: ({ id, remove }) => ({
        url: "/block/" + id,
        method: "POST",
        body: { remove },
      }),
      invalidatesTags: ["Me", "Room", "Requests", "Member", "Nearby"],
    }),
    report: b.mutation({
      query: (body) => ({ url: "/reports", method: "POST", body }),
      invalidatesTags: ["Reports"],
    }),
    moderation: b.query({
      query: () => "/moderation",
      providesTags: ["Reports"],
    }),
    review: b.mutation({
      query: ({ id, status }) => ({
        url: "/moderation/" + id,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["Reports"],
    }),
    upload: b.mutation({
      async queryFn({ asset, room }, { getState }) {
        try {
          const r = await uploadAsset(
            baseUrl + "/media/" + room,
            asset,
            getState().session.token,
          );
          const data = await r.json();
          return r.ok ? { data } : { error: { status: r.status, data } };
        } catch {
          return {
            error: {
              status: "FETCH_ERROR",
              data: { message: "Upload failed." },
            },
          };
        }
      },
    }),
  }),
});
export const store = configureStore({
  reducer: { session: session.reducer, [api.reducerPath]: api.reducer },
  middleware: (g) => g().concat(api.middleware),
});
export async function setSession(token) {
  if (token) await SecureStore.setItemAsync("session", token);
  else await SecureStore.deleteItemAsync("session");
  store.dispatch(api.util.resetApiState());
  store.dispatch(session.actions.set(token));
}
export async function restore() {
  let token = null;
  try {
    token = await SecureStore.getItemAsync("session");
  } finally {
    store.dispatch(session.actions.set(token));
  }
}
