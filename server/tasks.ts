import { Router } from "express";
import { z } from "zod";
import type { TaskStore } from "./task-store.ts";



const subtaskSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),
  done: z.boolean(),
});

const createTaskSchema = z.strictObject({
  title: z.string().trim().min(1).max(200),

  dueDate: z.iso.date().optional(),

  priority: z.enum([
    "low",
    "medium",
    "high",
  ]).optional(),

  workload: z.enum([
    "small",
    "medium",
    "large",
  ]).optional(),

  subtasks: z.array(subtaskSchema)
    .max(20)
    .refine(
      (items) =>
        new Set(
          items.map((item) =>
            item.title
              .normalize("NFKC")
              .toLowerCase()
              .replace(/\s+/g, "")
          )
        ).size === items.length
    )
    .optional(),
});

const updateTaskSchema = createTaskSchema
  .partial()
  .extend({
    done: z.boolean().optional(),
  })
  .refine(
    (changes) => Object.keys(changes).length > 0
  );


const taskNotFound = { error: "找不到这条任务。" };

export function taskRouter(tasks: TaskStore) {
  const router = Router();

  router.get("/", (_req, res) => {
    res.json(tasks.list());
  });

  router.post("/", (req, res) => {
    const input = createTaskSchema.safeParse(req.body);
    if (!input.success) {
  return res.status(400).json({
    error: "任务参数无效。",
    details: input.error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });
}
const { title, ...details } = input.data;

res.status(201).json(
  tasks.create(title, details)
);
  });

  router.patch("/:id", (req, res) => {
    const input = updateTaskSchema.safeParse(req.body);
    if (!input.success) {
      return res.status(400).json({ error: "请提供有效的 title 或 done 字段。" });
    }

    const updated = tasks.update(req.params.id, input.data);
    if (!updated) return res.status(404).json(taskNotFound);
    res.json(updated);
  });

  router.delete("/:id", (req, res) => {
    if (!tasks.remove(req.params.id)) return res.status(404).json(taskNotFound);
    res.sendStatus(204);
  });

  return router;
}
