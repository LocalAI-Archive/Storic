# Slides outline (PDF for the submission)

> The PDF is read **without a speaker**. Per slide: headline as a full statement, one large image, max. 2–3 bullets, font ≥ 30 pt. Export 16:9, fonts embedded, no animations, team name in the file name. On stage show at most slide 2 or a QR still.

## Slide 1 – Problem + users
- Headline: "Your important documents are scattered, and you can't upload them to a cloud AI."
- Image: messy Downloads folder / pile of paper
- One sourced number

## Slide 2 – Solution / main feature
- Product name + one sentence "what, not how"
- Large annotated screenshot: messy file → preview (name, folder, reason) → answer with source

## Slide 3 – Local inference
- Mini architecture: web UI → loopback FastAPI → Lemonade → [model] on [verified device], **no internet arrow**
- 3 numbers: model/size/quantisation · tok/s or seconds per document · no paid cloud inference calls
- Optional: Task Manager screenshot under load

## Slide 4 – Built today vs. used
- Left: Lemonade, models, libraries, templates
- Right: built during the six-hour build window (analysis, filing, search, UI, badge …)
- Repo link + number of commits

## Slide 5 – Limits + next step
- One honest limit ("a small model can misread X, so we always ask before moving files")
- Next step: always-on in Docker, phone access, open interface
- Team, QR code to the repo
