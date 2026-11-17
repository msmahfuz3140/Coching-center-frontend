
## Getting Started this project

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

---

## Subject-wise course videos

Course videos are organised into **subject folders** (Math, English, Physics, ...). Folders are
created per course from the admin panel, so names are fully dynamic — nothing is hardcoded.

### Admin

1. Go to **Admin → Courses → Videos** (`/admin/courses/[id]/videos`).
2. Create folders in the **Subject Folders** panel (rename / delete supported).
3. When adding a video, pick the course's subject folder. The folder is required for new videos.
   Deleting a folder that still has videos asks for confirmation and moves those videos to
   **Uncategorized** instead of deleting them.

### Student

Course page (`/courses/[slug]`) lists the course's subject folders first. Opening a folder loads
only that folder's videos (`GET /api/courses/[slug]/videos?subjectId=...`), with pagination and
lazy-loaded thumbnails. Videos uploaded before this feature appear in a separate
**Uncategorized** folder so nothing is lost.

### Data model (Prisma / MongoDB)

- `Subject` — `name`, `description`, `orderIndex`, `courseId` (unique per course).
- `Video.subjectId` — optional relation; `null` / missing means legacy/uncategorized.

### Applying schema changes

MongoDB has no traditional migrations. Run this once from a network that can reach Atlas:

```bash
npx prisma db push
```

This only adds the `subject` collection/indexes and the optional `video.subjectId` field; existing
courses and videos are preserved.
