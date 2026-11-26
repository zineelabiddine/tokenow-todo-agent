import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import type { ChatMessage } from "../shared/chat.ts";
import { createApp } from "./app.ts";
import { createJsonTaskStore } from "./task-store.ts";

async function startTestApp(t: TestContext) {
  const directory = await mkdtemp(join(tmpdir(), "todo-agent-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const filename = join(directory, "tasks.json");
  const conversations: ChatMessage[][] = [];
  const app = createApp({
    tasks: createJsonTaskStore(filename),
    async reply(messages) {
      conversations.push(messages);
      return "收到";
    },
  });

  const server = app.listen(0, "127.0.0.1");
  t.after(() => server[Symbol.asyncDispose]());
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;

  async function request(method: string, path: string, body?: unknown) {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return {
      status: response.status,
      body: response.status === 204 ? null : await response.json(),
    };
  }

  return { request, conversations, filename };
}

test("任务 API 可以创建、列出、修改和删除任务", async (t) => {
  const { request } = await startTestApp(t);
  const collection = "/api/tasks";
  assert.deepEqual(await request("GET", collection), { status: 200, body: [] });

  const created = await request("POST", collection, { title: " 买牛奶 " });
  assert.equal(created.status, 201);
  const task = created.body;
  assert.equal(typeof task.id, "string");
  assert.deepEqual(task, { id: task.id, title: "买牛奶", done: false });

  const item = collection + "/" + task.id;
  const completed = await request("PATCH", item, { done: true });
  assert.deepEqual(completed, { status: 200, body: { ...task, done: true } });
  const renamed = await request("PATCH", item, { title: "买面包" });
  assert.deepEqual(renamed, { status: 200, body: { ...task, title: "买面包", done: true } });
  assert.deepEqual((await request("GET", collection)).body, [renamed.body]);

  assert.deepEqual(await request("DELETE", item), { status: 204, body: null });
  assert.deepEqual((await request("GET", collection)).body, []);
});

test("任务 API 拒绝无效输入并区分不存在的任务", async (t) => {
  const { request } = await startTestApp(t);
  assert.equal((await request("POST", "/api/tasks", { title: " " })).status, 400);
  assert.equal((await request("PATCH", "/api/tasks/missing", {})).status, 400);
  assert.equal((await request("PATCH", "/api/tasks/missing", { done: true })).status, 404);
  assert.equal((await request("DELETE", "/api/tasks/missing")).status, 404);
});

test("更新已有 JSON 清单时保留其他任务和扩展字段", async (t) => {
  const { request, filename } = await startTestApp(t);
  const first = { id: "a", title: "买牛奶", done: false, priority: 1 };
  const second = { id: "b", title: "取快递", done: false };
  await writeFile(filename, JSON.stringify([first, second]));

  assert.equal((await request("PATCH", "/api/tasks/a", { done: true })).status, 200);
  assert.deepEqual(createJsonTaskStore(filename).list(), [{ ...first, done: true }, second]);
});

test("聊天 API 只将有效的完整对话传给智能体，并返回其回复", async (t) => {
  const { request, conversations } = await startTestApp(t);
  const messages = [
    { role: "user", content: "你好" },
    { role: "assistant", content: "你好！" },
    { role: "user", content: "今天有哪些待办？" },
  ];
  const valid = await request("POST", "/api/chat", { messages });
  assert.deepEqual(valid, { status: 200, body: { reply: "收到" } });

  const invalid = await request("POST", "/api/chat", { messages: messages.slice(0, 2) });
  assert.equal(invalid.status, 400);
  assert.deepEqual(conversations, [messages]);
});

test("任务 API 支持截止日期、优先级和工作量", async (t) => {
  const { request } = await startTestApp(t);

  const input = {
    title: "交实验报告",
    dueDate: "2030-06-15",
    priority: "high",
    workload: "large",
  };

  const created = await request(
    "POST",
    "/api/tasks",
    input,
  );

  assert.equal(created.status, 201);

  const task = created.body;

  assert.equal(task.title, input.title);
  assert.equal(task.dueDate, input.dueDate);
  assert.equal(task.priority, "high");
  assert.equal(task.workload, "large");
  assert.equal(task.done, false);

  const updated = await request(
    "PATCH",
    `/api/tasks/${task.id}`,
    {
      priority: "medium",
      workload: "small",
      done: true,
    },
  );

  assert.equal(updated.status, 200);
  assert.equal(updated.body.priority, "medium");
  assert.equal(updated.body.workload, "small");
  assert.equal(updated.body.done, true);

  // The original deadline must remain unchanged.
  assert.equal(updated.body.dueDate, input.dueDate);

  const listed = await request("GET", "/api/tasks");

  assert.equal(listed.status, 200);
  assert.deepEqual(listed.body, [updated.body]);
});

test("任务 API 拒绝无效的日期、优先级和工作量", async (t) => {
  const { request } = await startTestApp(t);

  const invalidInputs = [
    {
      title: "测试任务",
      dueDate: "not-a-date",
    },
    {
      title: "测试任务",
      dueDate: "2030-02-30",
    },
    {
      title: "测试任务",
      priority: "urgent",
    },
    {
      title: "测试任务",
      workload: "extreme",
    },
  ];

  for (const input of invalidInputs) {
    const response = await request(
      "POST",
      "/api/tasks",
      input,
    );

    assert.equal(response.status, 400);
  }

  // No invalid tasks should have been saved.
  const listed = await request("GET", "/api/tasks");

  assert.deepEqual(listed.body, []);
});

test("任务 API 支持创建、完成、添加和删除子任务", async (t) => {
  const { request } = await startTestApp(t);

  const subtasks = [
    { title: "制作PPT", done: false },
    { title: "复习研究内容", done: false },
    { title: "模拟答辩", done: false },
  ];

  const created = await request(
    "POST",
    "/api/tasks",
    {
      title: "准备答辩",
      priority: "high",
      subtasks,
    },
  );

  assert.equal(created.status, 201);
  assert.deepEqual(created.body.subtasks, subtasks);

  const path = `/api/tasks/${created.body.id}`;

  // Complete the first subtask.
  const completedSubtasks = subtasks.map(
    (item, index) => ({
      ...item,
      done: index === 0,
    }),
  );

  const completed = await request(
    "PATCH",
    path,
    { subtasks: completedSubtasks },
  );

  assert.equal(completed.status, 200);
  assert.equal(completed.body.subtasks[0].done, true);
  assert.equal(completed.body.done, false);

  // Add another subtask.
  const expanded = [
    ...completedSubtasks,
    { title: "检查资料", done: false },
  ];

  const added = await request(
    "PATCH",
    path,
    { subtasks: expanded },
  );

  assert.equal(added.status, 200);
  assert.equal(added.body.subtasks.length, 4);

  // Delete the additional subtask.
  const removed = await request(
    "PATCH",
    path,
    { subtasks: completedSubtasks },
  );

  assert.equal(removed.status, 200);
  assert.equal(removed.body.subtasks.length, 3);

  // Complete the remaining subtasks.
  const allCompleted = completedSubtasks.map(
    (item) => ({ ...item, done: true }),
  );

  const finished = await request(
    "PATCH",
    path,
    {
      subtasks: allCompleted,
      done: true,
    },
  );

  assert.equal(finished.status, 200);
  assert.equal(finished.body.done, true);
  assert.equal(finished.body.priority, "high");

  assert.deepEqual(
    finished.body.subtasks,
    allCompleted,
  );

  // Removing a parent removes its nested subtasks.
  const deleted = await request("DELETE", path);

  assert.equal(deleted.status, 204);

  const listed = await request("GET", "/api/tasks");

  assert.deepEqual(listed.body, []);
});

test("任务 API 拒绝重复、无效和过多的子任务", async (t) => {
  const { request } = await startTestApp(t);

  const invalidSubtasks = [
    [
      { title: "制作PPT", done: false },
      { title: "制作PPT", done: false },
    ],

    [
      { title: " ", done: false },
    ],

    [
      { title: "检查资料", done: "yes" },
    ],

    Array.from({ length: 21 }, (_, index) => ({
      title: `子任务${index + 1}`,
      done: false,
    })),
  ];

  for (const subtasks of invalidSubtasks) {
    const response = await request(
      "POST",
      "/api/tasks",
      {
        title: "准备答辩",
        subtasks,
      },
    );

    assert.equal(response.status, 400);
  }

  const listed = await request("GET", "/api/tasks");

  assert.deepEqual(listed.body, []);
});

test("重新读取任务清单时保留扩展字段和旧任务", async (t) => {
  const { request, filename } =
    await startTestApp(t);

  // Create a task using the original data structure.
  const basic = await request(
    "POST",
    "/api/tasks",
    { title: "买牛奶" },
  );

  assert.equal(basic.status, 201);

  // Create a task using the extended structure.
  const advanced = await request(
    "POST",
    "/api/tasks",
    {
      title: "准备答辩",
      dueDate: "2030-06-15",
      priority: "high",
      workload: "large",
      subtasks: [
        { title: "制作PPT", done: true },
        { title: "模拟答辩", done: false },
      ],
    },
  );

  assert.equal(advanced.status, 201);

  // Reopen the same JSON storage independently.
  const reopenedStore =
    createJsonTaskStore(filename);

  const saved = reopenedStore.list();

  assert.equal(saved.length, 2);

  assert.deepEqual(saved, [
    basic.body,
    advanced.body,
  ]);

  // Update the old task without losing the new task.
  reopenedStore.update(
    basic.body.id,
    { done: true },
  );

  const finalStore =
    createJsonTaskStore(filename);

  const finalTasks = finalStore.list();

  assert.equal(finalTasks[0]?.done, true);

  assert.deepEqual(
    finalTasks[1],
    advanced.body,
  );
});
