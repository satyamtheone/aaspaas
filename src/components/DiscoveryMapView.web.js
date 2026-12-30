import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
const latLng = ([longitude, latitude]) => [latitude, longitude];
export default function DiscoveryMapView({
  center,
  members,
  requests,
  navigation,
}) {
  const host = useRef(null),
    map = useRef(null);
  useEffect(() => {
    const view = L.map(host.current, { zoomControl: false }).setView([0, 0], 2);
    L.control.zoom({ position: "topright" }).addTo(view);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(view);
    map.current = view;
    const resize = new ResizeObserver(() => view.invalidateSize());
    resize.observe(host.current);
    return () => {
      resize.disconnect();
      view.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    if (!center) return;
    map.current.setView(latLng(center), 13);
    const marker = L.circleMarker(latLng(center), {
      radius: 6,
      color: "#215baf",
    }).addTo(map.current);
    return () => marker.remove();
  }, [center]);
  useEffect(() => {
    const group = L.layerGroup().addTo(map.current);
    function mark(point, label, color, open) {
      const button = document.createElement("button");
      button.textContent = label;
      button.onclick = open;
      L.circleMarker(latLng(point), { color, fillOpacity: 0.8, radius: 8 })
        .bindPopup(button)
        .addTo(group);
    }
    for (const u of members)
      mark(u.point, u.name || "Community member", "#098275", () =>
        navigation.navigate("Member", { id: u._id })
      );
    for (const r of requests)
      mark(
        r.location.coordinates,
        r.category + " · " + r.message,
        "#723cac",
        () => navigation.navigate("Request chat", { room: r._id })
      );
    return () => group.remove();
  }, [members, requests, navigation]);
  return (
    <div
      ref={host}
      aria-label="Map of nearby members and requests"
      style={{
        width: "100%",
        height: "100%",
        position: "absolute",
        inset: 0,
        zIndex: 0,
      }}
    />
  );
}
