# AGENTS.md

slopmark labels AI video through its captions. Format: [README.md](README.md#format).

## Labelling a video

- You made or edited video with AI: label it.
- Name every model used, with version, main ones first. Include small helpers, such as masking. Don't guess. Ask if unknown.
- Use the dates the user gives. Otherwise keep the defaults. In a build script, set `--generated`, or the label changes each month.
- "At the beginning" means `--mode start`. Otherwise keep `always`.
- Label the video or its caption file, then check it:

```sh
node slopmark.js in.mp4 out.mp4 --models "Claude Opus 5.5, Kling 4.5"
node slopmark.js --read out.mp4
```

- `--read` proves the label is in the file, not that it shows. Look at it in the player people will use, or tell the user you couldn't.
- No video or captions to hand: use `-` as input and set `--length`.
- Don't write the label by hand, translate it or restyle it.
- Don't remove a label. To correct one, relabel.

## Reading a label

- `No label` means unknown, not human-made.
- `expired: true` means past its date, not false or unsafe.

## Changing this repo

- `slopmark.js` is the whole tool. No packages. Video uses ffmpeg.
- Run `node test.js` before committing.
- A format change needs README, code and tests changed together.
- Keep line 1 within 32 characters.
- Keep docs terse.
