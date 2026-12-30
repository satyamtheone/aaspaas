import { showAlert } from "../data/alert";
import React, { useState } from "react";
import { Image, Switch } from "react-native";
import { useSelector } from "react-redux";
import {
  Screen,
  Card,
  Action,
  Label,
  Field,
  Row,
  Status,
} from "../components/UI";
import { api, setSession, baseUrl } from "../data/api";
import { pushSupported, registerNotifications } from "../data/notifications";
import { selectAsset } from "../data/device";
import { legal } from "../data/legal";
export function Auth({ navigation }) {
  const [register, toggle] = useState(false),
    [form, set] = useState({}),
    [verifying, setVerifying] = useState(false),
    [auth] = api.useAuthMutation();
  const fields = verifying
    ? ["code"]
    : register
      ? ["name", "email", "password", "phone", "home", "instagram", "facebook"]
      : ["email", "password"];

  return (
    <Screen>
      <Card>
        <Label title>{register ? "Create an account" : "Welcome back"}</Label>
        {fields.map((k) => (
          <Field
            key={k}
            label={k}
            autoCapitalize="none"
            secureTextEntry={k === "password"}
            value={form[k] || ""}
            onChangeText={(v) => set({ ...form, [k]: v })}
          />
        ))}
        <Action
          primary
          onPress={async () => {
            const result = await auth({
              ...form,
              mode: verifying ? "verify" : register ? "register" : "login",
            }).unwrap();
            if (result.verificationRequired) {
              setVerifying(true);
              showAlert(
                "Verify your email",
                result.delivery === "console"
                  ? "Enter the six-digit code printed in the terminal running npm run server."
                  : result.delivery === "email"
                    ? "Enter the six-digit code sent to your email."
                    : "Enter your six-digit code. In local development, check the terminal running npm run server.",
              );
            } else await setSession(result.token);
          }}
        >
          {verifying ? "Verify email" : register ? "Create account" : "Sign in"}
        </Action>
        <Action
          onPress={() => {
            setVerifying(false);
            toggle(!register);
          }}
        >
          {register ? "Already registered? Sign in" : "Create an account"}
        </Action>
      </Card>
      <LegalLinks navigation={navigation} />
    </Screen>
  );
}
export function LegalLinks({ navigation }) {
  return (
    <Row>
      {["Terms", "Privacy", "Account deletion"].map((k) => (
        <Action key={k} onPress={() => navigation.navigate(k)}>
          {k}
        </Action>
      ))}
    </Row>
  );
}
export function Legal({ route, navigation }) {
  return (
    <Screen>
      <Card>
        {legal[route.name].map(([tag, value], i) => (
          <Label key={i} title={tag === "h1" || tag === "h2"}>
            {value}
          </Label>
        ))}
      </Card>
      <LegalLinks navigation={navigation} />
    </Screen>
  );
}
export function Gate({ navigation }) {
  const [save] = api.useSaveProfileMutation();
  return (
    <Screen>
      <Card>
        <Label title>Terms of Use and Community Rules</Label>
        <Label>
          Read the community rules and privacy policy before continuing.
        </Label>
        <LegalLinks navigation={navigation} />
        <Action primary onPress={() => save({ accepted: true }).unwrap()}>
          I agree and continue
        </Action>
      </Card>
    </Screen>
  );
}
const fields = {
  name: "Legal full name",
  username: "Username",
  phone: "Mobile number",
  age: "Age",
  gender: "Gender",
  home: "Home address",
  current: "Current address",
};
const socials = ["instagram", "facebook", "linkedin", "twitter", "other"];
export function Avatar({ id }) {
  const token = useSelector((s) => s.session.token);
  return id ? (
    <Image
      source={{
        uri: baseUrl + "/media/" + id,
        headers: { Authorization: "Bearer " + token },
      }}
      style={{ width: 78, height: 78, borderRadius: 39 }}
    />
  ) : null;
}
export function Profile({ navigation }) {
  const q = api.useMeQuery(),
    [draft, set] = useState({}),
    [save] = api.useSaveProfileMutation(),
    [upload] = api.useUploadMutation(),
    [logout] = api.useLogoutMutation(),
    [block] = api.useBlockMutation();
  const profile = { ...q.data, ...draft },
    social = { ...q.data?.social, ...draft.social };
  return (
    <Screen tabScreen>
      <Status query={q} />
      <Card>
        <Label title>
          Profile completion ·{" "}
          {(q.data?.requirements || []).filter((i) => i.valid).length * 25}%
        </Label>
        {q.data?.requirements?.map((i) => (
          <Label key={i.label}>
            {i.valid ? "✓" : "○"} {i.label}
          </Label>
        ))}
        <Avatar id={profile.avatar} />
        <Action
          onPress={async () => {
            const asset = await selectAsset(true);
            if (asset) {
              const { id } = await upload({ asset, room: "avatar" }).unwrap();
              set({ ...draft, avatar: id });
            }
          }}
        >
          Change profile photo
        </Action>
        {profile.avatar && (
          <Action onPress={() => set({ ...draft, avatar: "" })}>
            Remove picture
          </Action>
        )}
        <Label>Avatar emoji</Label>
        <Row>
          {["😊", "😎", "🚀", "💪", "🎯", "🌟", "🔥", "🤝", "❤️", "🌈"].map(
            (emoji) => (
              <Action
                key={emoji}
                primary={profile.emoji === emoji}
                onPress={() => set({ ...draft, emoji })}
              >
                {emoji}
              </Action>
            ),
          )}
        </Row>
        {Object.entries(fields).map(([k, label]) =>
          k === "gender" ? (
            <Row key={k}>
              {["male", "female", "other", "prefer_not_to_say"].map((g) => (
                <Action
                  key={g}
                  primary={g === profile.gender}
                  onPress={() => set({ ...draft, gender: g })}
                >
                  {g.replaceAll("_", " ")}
                </Action>
              ))}
            </Row>
          ) : (
            <Field
              key={k}
              label={label}
              value={profile[k] || ""}
              onChangeText={(v) => set({ ...draft, [k]: v })}
            />
          ),
        )}
        <Row>
          <Label>Show my phone and addresses on my member profile</Label>
          <Switch
            accessibilityLabel="Share phone and addresses"
            value={!!profile.shareContact}
            onValueChange={(shareContact) => set({ ...draft, shareContact })}
          />
        </Row>
        <Label title>Social profiles</Label>
        {socials.map((k) => (
          <Field
            key={k}
            label={k}
            value={social[k] || ""}
            onChangeText={(v) =>
              set({ ...draft, social: { ...social, [k]: v } })
            }
          />
        ))}
        <Action
          primary
          onPress={async () => {
            await save({ ...draft, social }).unwrap();
            showAlert("Profile saved");
          }}
        >
          Save profile
        </Action>
      </Card>
      <Card>
        <Label title>Safety and privacy</Label>
        {pushSupported && (
          <Action
            onPress={async () => {
              await save({ pushToken: await registerNotifications() }).unwrap();
              showAlert("Notifications enabled");
            }}
          >
            Enable nearby notifications
          </Action>
        )}
        {profile.blocked?.map((id) => (
          <Action key={id} onPress={() => block({ id, remove: true }).unwrap()}>
            Unblock {id}
          </Action>
        ))}
        <LegalLinks navigation={navigation} />
        {profile.moderator && (
          <Action onPress={() => navigation.navigate("Moderation")}>
            Safety reports
          </Action>
        )}
        <Action
          onPress={async () => {
            await logout().unwrap();
            await setSession(null);
          }}
        >
          Sign out
        </Action>
      </Card>
    </Screen>
  );
}
export function Deletion({ navigation }) {
  const token = useSelector((s) => s.session.token),
    [confirm, set] = useState(""),
    [remove] = api.useDeleteAccountMutation();
  return (
    <Screen>
      <Card>
        <Label title>Delete your account</Label>
        <Label>
          This permanently deletes your Nearby Aid Now account and associated
          app data.
        </Label>
        {token ? (
          <>
            <Field
              label="Type DELETE to confirm"
              value={confirm}
              onChangeText={set}
            />
            <Action
              disabled={confirm !== "DELETE"}
              onPress={async () => {
                await remove(confirm).unwrap();
                await setSession(null);
                showAlert("Account deleted");
              }}
            >
              Permanently delete account
            </Action>
          </>
        ) : (
          <Action onPress={() => navigation.navigate("Auth")}>
            Sign in to continue
          </Action>
        )}
      </Card>
    </Screen>
  );
}
export function Member({ route, navigation }) {
  const id = route.params.id,
    q = api.useMemberQuery(id),
    [block] = api.useBlockMutation();
  return (
    <Screen>
      <Status query={q} />
      {q.data && (
        <Card>
          <Avatar id={q.data.avatar} />
          <Label title>
            {q.data.emoji} {q.data.name || "Community member"}
          </Label>
          <Label>
            {q.data.online ? "Online" : "Offline"}{" "}
            {q.data.distance != null
              ? " · " + q.data.distance.toFixed(1) + " km away"
              : ""}
          </Label>
          {Object.entries({
            Username: q.data.username,
            Age: q.data.age,
            Gender: q.data.gender?.replaceAll("_", " "),
            Phone: q.data.phone,
            "Home address": q.data.home,
            "Current address": q.data.current,
            "Last active":
              q.data.lastSeen && new Date(q.data.lastSeen).toLocaleString(),
            ...q.data.social,
          })
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <Label key={label}>
                {label} · {value}
              </Label>
            ))}
          <Label title>Feedback</Label>
          {q.data.feedback.map(({ feedback }, i) => (
            <Label key={i}>
              {feedback.rating} ★ · {feedback.comment}
            </Label>
          ))}
          <Action
            onPress={() =>
              navigation.navigate("Report", { kind: "user", target: id })
            }
          >
            Report user
          </Action>
          <Action
            onPress={async () => {
              await block({ id }).unwrap();
              navigation.goBack();
            }}
          >
            Block user
          </Action>
        </Card>
      )}
    </Screen>
  );
}
