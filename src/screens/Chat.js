import ChatPhoto from "../components/ChatPhoto";
import { Reveal, useChatMotion } from "../components/ChatMotion";
import { useChatJump } from "../components/useChatJump";
import { showAlert } from "../data/alert";
import { tabColors } from "../components/navigationTheme";
import {
  ActionChip,
  Byline,
  SmallButton,
  styles,
} from "../components/ChatElements";
import { useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useState } from "react";
import {
  AppState,
  FlatList,
  ScrollView,
  View,
  Text,
  TextInput,
  Pressable,
  Linking,
} from "react-native";
import { useSelector } from "react-redux";
import { useVideoPlayer, VideoView } from "expo-video";
import {
  Screen,
  Card,
  Row,
  Label,
  Action,
  Field,
  Status,
} from "../components/UI";
import { api, baseUrl } from "../data/api";
import { position, selectAsset } from "../data/device";
export function Video({ source }) {
  const player = useVideoPlayer(source);
  return (
    <VideoView
      player={player}
      style={{ height: 185, width: "100%" }}
      nativeControls
    />
  );
}
function Message({
  item,
  navigation,
  onReply,
  onPin,
  onOpen,
  onJump,
  highlighted,
  motion,
  token,
  mine,
}) {
  const [menu, setMenu] = useState(false);
  const media = item.type === "image" || item.type === "video";
  return (
    <View
      style={[
        styles.bubble,
        mine && styles.mine,
        media && styles.media,
        highlighted && styles.highlight,
      ]}
    >
      <View style={styles.line}>
        <View style={{ flexShrink: 1 }}>
          <Byline
            id={item.author}
            name={item.name}
            created={item.created}
            navigation={navigation}
          />
        </View>
        <SmallButton
          label="Message actions"
          expanded={menu}
          onPress={() => setMenu(!menu)}
        >
          •••
        </SmallButton>
      </View>
      {item.reply && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={"Go to original message: " + item.reply.text}
          onPress={() => onJump(item.reply.id)}
          style={styles.preview}
        >
          <Text numberOfLines={2} style={styles.meta}>
            ↳ {item.reply.text}
          </Text>
        </Pressable>
      )}
      {item.type === "image" ? (
        <ChatPhoto id={item.body} onOpen={() => onOpen(item._id)} />
      ) : item.type === "video" ? (
        <Video
          source={{
            uri: baseUrl + "/media/" + item.body,
            headers: { Authorization: "Bearer " + token },
          }}
        />
      ) : item.type === "link" || item.type === "location" ? (
        <Action
          onPress={() =>
            Linking.openURL(
              item.type === "location"
                ? "https://maps.google.com/?q=" +
                    [...item.point].reverse().join(",")
                : item.body,
            )
          }
        >
          {item.body}
        </Action>
      ) : (
        <Text selectable style={styles.body}>
          {item.body}
        </Text>
      )}
      {menu && (
        <Reveal enabled={motion}>
          <View style={[styles.line, { flexWrap: "wrap" }]}>
            <ActionChip
              title="Reply"
              onPress={() => {
                setMenu(false);
                onReply(item);
              }}
            />
            <ActionChip
              title="Pin"
              onPress={async () => {
                await onPin(item._id);
                setMenu(false);
              }}
            />
            <ActionChip
              title="Report"
              onPress={() => {
                setMenu(false);
                navigation.navigate("Report", {
                  kind: "message",
                  target: item._id,
                });
              }}
            />
          </View>
        </Reveal>
      )}
    </View>
  );
}
export function Chat({ route, navigation }) {
  const room = route.params?.room || "community",
    q = api.useRoomQuery(room, { pollingInterval: 12000 }),
    me = api.useMeQuery(),
    [body, setBody] = useState(""),
    [reply, setReply] = useState(null),
    [send] = api.useSendMutation(),
    [upload] = api.useUploadMutation(),
    token = useSelector((s) => s.session.token);
  const [visit] = api.useVisitRoomMutation();
  useFocusEffect(
    useCallback(() => {
      const tick = () => {
        if (AppState.currentState === "active") visit(room);
      };
      tick();
      const timer = setInterval(tick, 45000);
      const sub = AppState.addEventListener("change", (state) => {
        if (state === "active") visit(room);
      });
      return () => {
        clearInterval(timer);
        sub.remove();
      };
    }, [room, visit]),
  );
  const r = q.currentData?.request;
  const motion = useChatMotion(),
    jump = useChatJump(room, q.currentData?.messages, motion);
  const [unpin, { isLoading: removing }] = api.useUnpinMutation();
  const [collapsed, setCollapsed] = useState(false),
    [toolsOpen, setToolsOpen] = useState(false);
  const [pin] = api.usePinMutation(),
    [people, setPeople] = useState(false),
    [emoji, setEmoji] = useState(false);
  const nearby = api.useNearbyQuery(2, { skip: !people });
  function open(id) {
    navigation.navigate("Message", { room, id });
  }

  async function post(type, content, point) {
    await send({
      room,
      type,
      body: content,
      point,
      reply: reply?._id,
    }).unwrap();
    setBody("");
    setReply(null);
    setToolsOpen(false);
    setEmoji(false);
  }
  return (
    <Screen tabScreen={route.name === "Chat"} scroll={false} compact>
      <Status query={q} />
      {r && (
        <View style={styles.header}>
          <View style={styles.line}>
            <Text numberOfLines={1} style={styles.heading}>
              {r.category}
              {r.urgent ? " · Urgent" : ""}
              {collapsed ? " · " + r.message : ""}
            </Text>
            <SmallButton
              label={collapsed ? "Expand request" : "Minimize request"}
              expanded={!collapsed}
              onPress={() => setCollapsed(!collapsed)}
            >
              {collapsed ? "Expand" : "Minimize"}
            </SmallButton>
          </View>
          {!collapsed && (
            <>
              <ScrollView style={{ maxHeight: 100 }} nestedScrollEnabled>
                <Text style={styles.body}>{r.message}</Text>
              </ScrollView>
              <Byline
                id={r.author}
                name={
                  q.data.creator?.name || q.data.creator?.username || r.name
                }
                created={r.created}
                navigation={navigation}
              />
              <Row>
                <SmallButton
                  onPress={() =>
                    navigation.navigate("Report", {
                      kind: "request",
                      target: r._id,
                    })
                  }
                >
                  Report
                </SmallButton>
                {r.author === me.data?._id && !r.closed && (
                  <SmallButton
                    onPress={() => navigation.navigate("Fulfill", { room })}
                  >
                    Fulfill request
                  </SmallButton>
                )}
              </Row>
            </>
          )}
        </View>
      )}
      <View style={[styles.line, { flexWrap: "wrap" }]}>
        {q.data?.presence && (
          <Text style={styles.meta}>
            {q.data.presence.connected} connected · {q.data.presence.online}{" "}
            online · {q.data.presence.inactive} inactive
          </Text>
        )}
        {room === "community" && (
          <SmallButton expanded={people} onPress={() => setPeople(!people)}>
            Nearby users
          </SmallButton>
        )}
      </View>
      {people && (
        <Row>
          {nearby.data
            ?.filter((u) => u.online)
            .map((u) => (
              <Action
                key={u._id}
                onPress={() => navigation.navigate("Member", { id: u._id })}
              >
                {u.name}
              </Action>
            ))}
          {nearby.data?.length === 0 && <Label>No active users nearby.</Label>}
        </Row>
      )}
      {q.currentData?.pinned && (
        <Reveal enabled={motion}>
          <View style={[styles.header, styles.line]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go to pinned message"
              style={{ flex: 1, paddingVertical: 6 }}
              onPress={() => jump.jump(q.currentData.pinned._id)}
            >
              <Text style={styles.author}>Pinned message</Text>
              <Text style={styles.meta} numberOfLines={1}>
                {q.currentData.pinned.name} ·{" "}
                {q.currentData.pinned.type === "text"
                  ? q.currentData.pinned.body
                  : q.currentData.pinned.type}
              </Text>
            </Pressable>
            {me.data?.complete && !r?.closed && (
              <SmallButton
                label="Unpin message"
                disabled={removing}
                onPress={async () => {
                  try {
                    await unpin({
                      room,
                      id: q.currentData.pinned._id,
                    }).unwrap();
                  } catch (e) {
                    showAlert(
                      "Unpin message",
                      e?.data?.message || "Please try again.",
                    );
                  }
                }}
              >
                ✕
              </SmallButton>
            )}
          </View>
        </Reveal>
      )}
      {jump.history && (
        <SmallButton onPress={jump.live}>Back to latest messages</SmallButton>
      )}
      <FlatList
        ref={jump.list}
        onScrollToIndexFailed={jump.recover}
        style={{ flex: 1 }}
        onScrollBeginDrag={() => {
          if (r) setCollapsed(true);
        }}
        inverted
        data={[...jump.items].reverse()}
        keyExtractor={(m) => m._id}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) => (
          <Message
            item={item}
            mine={item.author === me.data?._id}
            token={token}
            navigation={navigation}
            onReply={setReply}
            onPin={(id) => pin({ room, id }).unwrap()}
            onOpen={open}
            onJump={jump.jump}
            highlighted={jump.highlight === item._id}
            motion={motion}
          />
        )}
      />
      {r?.closed ? (
        <Label>
          Request fulfilled ·{" "}
          {r.feedback
            ? r.feedback.rating + " ★ · " + r.feedback.comment
            : "Closed without feedback"}
        </Label>
      ) : !me.data?.complete ? (
        <Action
          onPress={() =>
            route.name === "Chat"
              ? navigation.navigate("Profile")
              : navigation.navigate("Main", { screen: "Profile" })
          }
        >
          Complete your profile to message
        </Action>
      ) : (
        <>
          {reply && (
            <Reveal enabled={motion}>
              <View style={[styles.preview, styles.line]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.author}>Replying to {reply.name}</Text>
                  <Text numberOfLines={1} style={styles.meta}>
                    {reply.type === "text" ? reply.body : reply.type}
                  </Text>
                </View>
                <SmallButton
                  label="Cancel reply"
                  onPress={() => setReply(null)}
                >
                  ✕
                </SmallButton>
              </View>
            </Reveal>
          )}
          {emoji && (
            <Row>
              {["😊", "❤️", "🙏", "👍", "🎉", "🤝"].map((e) => (
                <Action
                  key={e}
                  onPress={() => {
                    setBody(body + e);
                    setEmoji(false);
                  }}
                >
                  {e}
                </Action>
              ))}
            </Row>
          )}
          <View style={styles.composer}>
            <SmallButton
              label="Attachments and emoji"
              expanded={toolsOpen}
              onPress={() => {
                setToolsOpen(!toolsOpen);
                setEmoji(false);
              }}
            >
              {toolsOpen ? "Close" : "＋"}
            </SmallButton>
            <TextInput
              multiline
              accessibilityLabel="Message"
              placeholder="Message…"
              placeholderTextColor={tabColors.idle}
              maxLength={1000}
              value={body}
              onChangeText={setBody}
              style={styles.input}
            />
            <Action
              primary
              disabled={!body.trim()}
              onPress={() =>
                post(/^https?:\/\//i.test(body) ? "link" : "text", body)
              }
            >
              Send
            </Action>
          </View>
          {toolsOpen && (
            <Row>
              <SmallButton onPress={() => setEmoji(!emoji)}>Emoji</SmallButton>
              <Action
                onPress={async () => {
                  const a = await selectAsset();
                  if (a) {
                    const { id } = await upload({ asset: a, room }).unwrap();
                    await post(a.type === "video" ? "video" : "image", id);
                  }
                }}
              >
                Photo / video
              </Action>
              <Action
                onPress={async () => {
                  const p = await position();
                  await post("location", p.place, p.point);
                }}
              >
                Location
              </Action>
            </Row>
          )}
        </>
      )}
    </Screen>
  );
}
export function Fulfill({ route, navigation }) {
  const { room } = route.params,
    q = api.useRoomQuery(room),
    [helper, setHelper] = useState(""),
    [rating, setRating] = useState(0),
    [comment, setComment] = useState(""),
    [close] = api.useCloseMutation();
  return (
    <Screen>
      <Status query={q} />
      {q.data && (
        <Card>
          <Label title>Fulfill help request</Label>
          {q.data.helpers.length ? (
            <>
              <Label>Choose who helped you</Label>
              <Row>
                {q.data.helpers.map((u) => (
                  <Action
                    key={u._id}
                    primary={u._id === helper}
                    onPress={() => setHelper(u._id)}
                  >
                    {u.name}
                  </Action>
                ))}
              </Row>
              <Row>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Action
                    key={n}
                    primary={rating === n}
                    onPress={() => setRating(n)}
                  >
                    {n} ★
                  </Action>
                ))}
              </Row>
              <Field
                label="Feedback"
                value={comment}
                onChangeText={setComment}
              />
            </>
          ) : (
            <Label>
              Nobody else has joined this chat. Close without feedback?
            </Label>
          )}
          <Action
            primary
            onPress={async () => {
              await close({ room, helper, rating, comment }).unwrap();
              navigation.goBack();
            }}
          >
            Confirm and close
          </Action>
        </Card>
      )}
    </Screen>
  );
}

export function Reference({ route, navigation }) {
  const q = api.useMessageQuery(route.params),
    token = useSelector((s) => s.session.token);
  return (
    <Screen>
      <Status query={q} />
      {q.data && (
        <Card>
          <Byline
            id={q.data.author}
            name={q.data.name}
            created={q.data.created}
            navigation={navigation}
          />
          {q.data.type === "image" ? (
            <ChatPhoto id={q.data.body} expanded />
          ) : q.data.type === "video" ? (
            <Video
              source={{
                uri: baseUrl + "/media/" + q.data.body,
                headers: { Authorization: "Bearer " + token },
              }}
            />
          ) : (
            <Label>{q.data.body}</Label>
          )}
        </Card>
      )}
    </Screen>
  );
}
