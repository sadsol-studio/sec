import { expect, test } from "@playwright/test";

test("catalog contains the original and introductory courses", async ({ request }) => {
  const response = await request.get("/en/courses");
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain("Linear regression");
  expect(html).toContain("Python foundations");
});

test("course landing page and lesson are independent and localized", async ({ request }) => {
  const course = await request.get("/en/courses/python-foundations");
  expect(course.status()).toBe(200);
  expect(await course.text()).toContain("Python foundations");
  const lesson = await request.get("/ru/courses/python-foundations/python-variables");
  expect(lesson.status()).toBe(200);
  expect(await lesson.text()).toContain("Первая программа Python: переменные и арифметика");
});

test("lesson IDs cannot be borrowed by another course", async ({ request }) => {
  const invalid = await request.get("/en/courses/python-foundations/measure-the-error");
  expect(invalid.status()).toBe(404);
  const preserved = await request.get("/en/courses/linear-regression/measure-the-error");
  expect(preserved.status()).toBe(200);
});

test("unknown courses return 404", async ({ request }) => {
  expect((await request.get("/en/courses/no-such-course")).status()).toBe(404);
});

test("new learners start with Python and maintain separate course progress", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("link", { name: "Start course" }).click({ timeout: 6000 });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your first Python program: variables and arithmetic");
  await page.getByRole("button", { name: "Mark lesson complete" }).click();
  await expect(page.getByRole("button", { name: "Mark as incomplete" })).toBeVisible();
  await page.getByRole("link", { name: "My profile" }).click();
  await expect(page.locator(".profile-panel").filter({ hasText: "Python foundations" })).toContainText("1 of 14 lessons complete");
  await expect(page.locator(".profile-panel").filter({ hasText: "Linear regression" })).toContainText("0 of 3 lessons complete");
  await page.goto("/en");
  await expect(page.getByRole("link", { name: "Continue course" })).toHaveAttribute("href", /python-function-basics$/);
});

test("catalog rejects globally duplicate lesson IDs and unknown course prerequisites", async () => {
  const { catalog, validateCatalog } = await import("../app/content/catalog");
  const intro = catalog.find((course)=>course.id === "python-foundations")!;
  const regression = catalog.find((course)=>course.id === "linear-regression")!;
  expect(() => validateCatalog([intro, { ...regression, requires: [intro.id], modules: undefined, project: undefined, lessons: [{ ...regression.lessons[0], id: intro.lessons[0].id }] }])).toThrow("Duplicate lesson ID");
  expect(() => validateCatalog([{ ...intro, requires: ["unknown-course"] }, regression])).toThrow("Course prerequisites");
  expect(() => validateCatalog([{ ...intro,project:{...intro.project!,brief:{...intro.project!.brief!,lessons:["nonexistent"]}} },regression])).toThrow("Project references must be unique lessons within the course");
});

test("external lecture loads only after explicit consent", async ({ page }) => {
  await page.route("https://www.youtube-nocookie.com/**", (route) => route.fulfill({ body: "<html><body>Video provider fixture</body></html>" }));
  await page.goto("/en/courses/python-foundations/python-variables");
  const embed = page.locator('iframe[src*="youtube-nocookie.com"]');
  await expect(embed).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Watch on YouTube" })).toHaveAttribute("href", "https://www.youtube.com/watch?v=ylhcZZ7O3Tk");
  await page.getByRole("button", { name: "Load YouTube video" }).click();
  await expect(embed).toHaveAttribute("src", "https://www.youtube-nocookie.com/embed/ylhcZZ7O3Tk");
  await expect(embed).toHaveAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  await page.getByRole("button", { name: "Close video" }).click();
  await expect(embed).toHaveCount(0);
});
