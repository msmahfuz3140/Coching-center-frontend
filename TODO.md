# TODO

- [x] Implement Course Access modal UI in `src/app/admin/users/page.tsx`
  - [x] Add state + modal open/close logic
  - [x] Fetch courses + approvedCourseIds for selected user
  - [x] Render checkbox list of all courses
  - [x] Pre-check already approved courses
  - [x] Save selection via PATCH `/api/admin/users/course-access`
  - [x] Update UI + toast on success/failure
