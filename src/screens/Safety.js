import React, { useState } from "react";
import {
  Screen,
  Card,
  Row,
  Label,
  Action,
  Field,
  Status,
} from "../components/UI";
import { api } from "../data/api";
export function Report({ route, navigation }) {
  const [reason, set] = useState(""),
    [details, setDetails] = useState(""),
    [send] = api.useReportMutation();
  return (
    <Screen>
      <Card>
        <Label title>Report {route.params.kind}</Label>
        <Label>Choose a reason</Label>
        <Row>
          {[
            "Harassment or bullying",
            "Threats or unsafe behavior",
            "Spam or scam",
            "Inappropriate content",
            "Personal information or privacy",
            "Other policy concern",
          ].map((value) => (
            <Action
              key={value}
              primary={reason === value}
              onPress={() => set(value)}
            >
              {value}
            </Action>
          ))}
        </Row>
        <Field
          multiline
          label="Details (optional)"
          maxLength={1000}
          value={details}
          onChangeText={setDetails}
        />
        <Action
          primary
          disabled={!reason.trim()}
          onPress={async () => {
            await send({ ...route.params, reason, details }).unwrap();
            navigation.goBack();
          }}
        >
          Submit report
        </Action>
      </Card>
    </Screen>
  );
}
export function Moderation() {
  const q = api.useModerationQuery(),
    [review] = api.useReviewMutation();
  return (
    <Screen>
      <Label title>Safety reports</Label>
      <Action onPress={q.refetch}>Refresh</Action>
      <Status query={q} />
      {q.data?.length === 0 && (
        <Label>No reports are waiting for review.</Label>
      )}
      {q.data?.map((r) => (
        <Card key={r._id}>
          <Label title>
            {r.kind} · {r.status}
          </Label>
          <Label>{r.reason}</Label>
          <Label muted>{r.content}</Label>
          {!!r.details && <Label>{r.details}</Label>}
          <Row>
            {[
              "reviewing",
              "resolved",
              "dismissed",
              ...(r.kind === "user" ? [] : ["remove"]),
            ].map((status) => (
              <Action
                key={status}
                onPress={() => review({ id: r._id, status }).unwrap()}
              >
                {status}
              </Action>
            ))}
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
