# slopmark

A best before date for AI video, carried in its captions.

```
[AI SLOP, BEST BEFORE JUN 2027]
[Generated DEC 2026, Claude Opus 5.5, Kling 4.5]
```

| Start | Speech |
|---|---|
| ![Both label lines at the bottom of a video](images/start.png) | ![The first label line above two lines of speech](images/speech.png) |

## Why

AI video dates fast. Food tells you what's in it and when it goes off. This does the same for video, for people and for software.

Captions already work on most players, so nothing new is needed to show it.

## Format

1. **Line 1, required:** `[AI SLOP, BEST BEFORE MMM YYYY]`. Capitals, English month. 31 characters, so it fits a 32-character TV caption row.
2. **Line 2, at least once:** `[Generated MMM YYYY, model, model]`. List every model.
3. Plain text only. No styling or position.
4. During speech, line 1 goes above the words. Never change the words.
5. The date lasts to the end of its month.
6. Readers ignore case, line breaks and tags.
7. One label per file. Relabelling replaces it.

## Example

Before:

```
1
00:00:04,000 --> 00:00:07,000
The tide is coming in.
```

After:

```
1
00:00:00,000 --> 00:00:04,000
[AI SLOP, BEST BEFORE JUN 2027]
[Generated DEC 2026, Claude Opus 5.5, Kling 4.5]

2
00:00:04,000 --> 00:00:07,000
[AI SLOP, BEST BEFORE JUN 2027]
The tide is coming in.
```

## Use

Needs Node. Takes `.srt` or `.vtt`.

```sh
# add
node slopmark.js in.srt out.srt --models "Claude Opus 5.5, Kling 4.5"

# no captions yet
node slopmark.js - out.srt --length 1:30 --models "Kling 4.5"

# read
node slopmark.js --read out.srt
```

```json
{
  "bestBefore": "2027-06",
  "generated": "2026-12",
  "models": ["Claude Opus 5.5", "Kling 4.5"],
  "expired": false
}
```

| Option | Default |
|---|---|
| `--models` | Required |
| `--generated "DEC 2026"` | This month |
| `--best "JUN 2027"` | Six months after generated |
| `--length 1:30` | End of the last caption |
| `--mode always\|gaps\|start` | `always` |

Then upload the file as the video's captions.

## Limits

- Only shows with captions on.
- Anyone can delete it. It informs, it doesn't prove.

MIT
