import { useEffect, useRef, useState } from "react";
import { api } from "../data/api";
import { showAlert } from "../data/alert";

export function useChatJump(room, latest, animated) {
  const list = useRef(null),
    retry = useRef(null),
    clear = useRef(null),
    sequence = useRef(0);
  const [anchor, setAnchor] = useState(null),
    [target, setTarget] = useState(null),
    [highlight, setHighlight] = useState(null);
  const [fetchContext, context] = api.useLazyMessageContextQuery();
  const history =
    anchor?.room === room &&
    context.originalArgs?.id === anchor.id &&
    context.originalArgs?.room === room &&
    !context.isError
      ? context.currentData
      : null;
  const items = history || latest || [];
  function cancel() {
    clearTimeout(retry.current);
    clearTimeout(clear.current);
    sequence.current++;
  }
  function live() {
    cancel();
    setAnchor(null);
    setTarget(null);
    setHighlight(null);
  }
  useEffect(() => {
    live();
    return cancel;
  }, [room]);
  async function jump(id) {
    cancel();
    const request = sequence.current;
    try {
      if (!items.some((m) => m._id === id)) {
        if (latest?.some((m) => m._id === id)) setAnchor(null);
        else {
          await fetchContext({ room, id }).unwrap();
          if (request !== sequence.current) return;
          setAnchor({ room, id });
        }
      }
      if (request === sequence.current) setTarget({ id, request });
    } catch (e) {
      if (request === sequence.current)
        showAlert(
          "Original message",
          e?.data?.message || "Could not load the message.",
        );
    }
  }
  const index = target
    ? items.length - 1 - items.findIndex((m) => m._id === target.id)
    : -1;
  useEffect(() => {
    if (!target || index < 0 || index >= items.length) return;
    const frame = requestAnimationFrame(() => {
      list.current?.scrollToIndex({ index, viewPosition: 0.5, animated });
      setHighlight(target.id);
      clear.current = setTimeout(() => {
        setHighlight(null);
        setTarget(null);
        clearTimeout(retry.current);
      }, 2400);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(clear.current);
    };
  }, [target, index, items.length, animated]);
  function recover({ index, averageItemLength }) {
    if (!target || target.request !== sequence.current) return;
    list.current?.scrollToOffset({
      offset: Math.max(0, averageItemLength * index),
      animated: false,
    });
    clearTimeout(retry.current);
    retry.current = setTimeout(() => {
      if (sequence.current === target.request)
        list.current?.scrollToIndex({
          index,
          viewPosition: 0.5,
          animated: false,
        });
    }, 100);
  }
  return { items, list, highlight, jump, recover, live, history: !!history };
}
