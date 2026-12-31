# AGENTS.md

slopmark labels AI video through its captions. Format: [README.md](README.md#format).

## Labelling a video

- You made or edited video with AI: label it.
- Name every model used, with version. Don't guess. Ask if unknown.
- Use the date the user gives. Otherwise keep the default.
- Label the caption file, then check it:

```sh
node slopmark.js in.srt out.srt --models "Claude Opus 5.5, Kling 4.5"
node slopmark.js --read out.srt
```

- No captions: use `-` as input and set `--length` to the video's length.
- Don't write the label by hand, translate it or restyle it.
- Don't remove a label. To correct one, relabel.

## Reading a label

- `No label` means unknown, not human-made.
- `expired: true` means past its date, not false or unsafe.

## Changing this repo

- `slopmark.js` is the whole tool. No dependencies.
- Run `node test.js` before committing.
- A format change needs README, code and tests changed together.
- Keep line 1 within 32 characters.
- Keep docs terse.
