# Skolengo (ENT)

School timetable and homework from Skolengo/Kosmos ENT platforms (complements PRONOTE and EcoleDirecte). Cloud service, France only.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Skolengo (ENT)** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Log in to your school's Skolengo ENT once, outside Gladys, to obtain an OpenID Connect refresh token (the same login the Skolengo mobile app uses). Then open the **Configuration** tab and fill in: the discovery URL (`.well-known/openid-configuration`) of your ENT, the client ID (and secret if required), the refresh token and the student ID. Time zone, days ahead (default 14) and refresh interval (default 15 minutes, minimum 5) are optional. Click **Test the connection**: the integration reads your data and shows its status. If Skolengo refuses the token, paste a new one. The service rotates the token, the integration stores the new one itself.

## Usage

Once configured, add the **Skolengo** device from the discovery screen. It has five read-only sensors: pending homework, lessons today, cancelled lessons today (counters), next lesson and next homework (texts). They are refreshed at the chosen interval and can be used in dashboards and scenes. The timetable and homework endpoints are those of the Skolengo mobile app; they are not an official public API and may change.

## Scenes and dashboards

**Triggers**: _New homework_ (filter by subject; variables: subject, title, due date) and _Lesson cancelled_ (variables: subject, title, start, room). They fire once per new item, never on the first read after a start. **Action**: _Refresh Skolengo_ reads the data now and returns the pending homework, the lessons today and the cancelled lessons today. **Widget**: _School overview_ shows the counters, the next lesson and homework, the pending homework list and a refresh button.

## Limits

Only the first 10 new items of one read fire a trigger. The list of already seen homework is kept in memory: after a restart, the first read starts again silently.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-skolengo-ent/issues).
