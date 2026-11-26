
import { useEffect, useState } from "react";

type Subtask = {
  title: string;
  done: boolean;
};

type Task = {
  id: string;
  title: string;
  done: boolean;
  dueDate?: string;
  priority?: "low" | "medium" | "high";
  workload?: "small" | "medium" | "large";
  subtasks?: Subtask[];
};

type Filter =
  | "all"
  | "pending"
  | "completed"
  | "today"
  | "overdue";

type Props = {
  pending: boolean;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
};

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "全部" },
  { value: "pending", label: "待完成" },
  { value: "completed", label: "已完成" },
  { value: "today", label: "今天" },
  { value: "overdue", label: "逾期" },
];

const priorityLabels = {
  high: "高",
  medium: "中",
  low: "低",
};

const workloadLabels = {
  large: "大",
  medium: "中",
  small: "小",
};

function localDate(): string {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function TaskDashboard({
  pending,
  busy,
  onBusyChange,
}: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mutationError, setMutationError] = useState("");

  useEffect(() => {
    if (pending || busy) return;

    const controller = new AbortController();

    async function loadTasks() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch("/api/tasks", {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("加载任务失败");
        }

        const data: Task[] = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("任务数据格式错误");
        }

        if (!controller.signal.aborted) {
          setTasks(data);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("无法加载任务，请点击刷新重试。");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadTasks();

    return () => controller.abort();
  }, [pending, busy, revision]);

  const today = localDate();

  function isOverdue(task: Task): boolean {
    return (
      !task.done &&
      !!task.dueDate &&
      task.dueDate < today
    );
  }

  const total = tasks.length;
  const completed = tasks.filter(
    (task) => task.done
  ).length;
  const remaining = total - completed;
  const overdue = tasks.filter(isOverdue).length;

  const progress = total
    ? Math.round((completed / total) * 100)
    : 0;

  const visibleTasks = tasks.filter((task) => {
    const keyword = search.trim().toLowerCase();

    if (
      keyword &&
      !task.title.toLowerCase().includes(keyword)
    ) {
      return false;
    }

    switch (filter) {
      case "pending":
        return !task.done;

      case "completed":
        return task.done;

      case "today":
        return task.dueDate === today;

      case "overdue":
        return isOverdue(task);

      default:
        return true;
    }
  });
  const priorityOrder = {
  high: 3,
  medium: 2,
  low: 1,
};

visibleTasks.sort((a, b) => {
  // Completed tasks appear last.
  if (a.done !== b.done) {
    return Number(a.done) - Number(b.done);
  }

  // Overdue tasks appear first.
  if (isOverdue(a) !== isOverdue(b)) {
    return Number(isOverdue(b)) -
      Number(isOverdue(a));
  }

  // Higher priority appears first.
  const priorityA = a.priority
    ? priorityOrder[a.priority]
    : 0;

  const priorityB = b.priority
    ? priorityOrder[b.priority]
    : 0;

  if (priorityA !== priorityB) {
    return priorityB - priorityA;
  }

  // Earlier deadlines appear first.
  return (a.dueDate ?? "9999-12-31")
    .localeCompare(b.dueDate ?? "9999-12-31");
});

  async function toggleTask(task: Task) {
    if (pending || busy || loading) return;

    onBusyChange(true);
    setMutationError("");

    try {
      const response = await fetch(
        `/api/tasks/${encodeURIComponent(task.id)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            done: !task.done,
          }),
        },
      );

      if (!response.ok) {
        throw new Error("更新失败");
      }
    } catch {
      setMutationError(
        "无法确认更新结果，正在重新加载任务。",
      );
    } finally {
      setRevision((value) => value + 1);
      onBusyChange(false);
    }
  }

  const stats = [
    { label: "全部任务", value: total, style: "total" },
    { label: "待完成", value: remaining, style: "pending" },
    { label: "已完成", value: completed, style: "completed" },
    { label: "已逾期", value: overdue, style: "overdue" },
  ];

  return (
    <aside className="task-dashboard">
      <div className="dashboard-heading">
        <div>
          <h2>我的待办</h2>
          <p>管理任务，记录每一点进步。</p>
        </div>

        <button
          className="refresh-button"
          aria-label="刷新任务"
          disabled={pending || busy || loading}
          onClick={() => {
            setRevision((value) => value + 1);
          }}
        >
          ↻
        </button>
      </div>

      <div className="dashboard-stats">
        {stats.map((stat) => (
          <div
            key={stat.style}
            className={`stat-card stat-${stat.style}`}
          >
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </div>
        ))}
      </div>

      <div className="completion-card">
        <div className="progress-heading">
          <span>总体完成进度</span>
          <strong>{progress}%</strong>
        </div>

        <div
          className="progress-track"
          role="progressbar"
          aria-label="总体完成进度"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div
            className="progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <small>
          已完成 {completed} / {total} 项任务
        </small>
      </div>

      <input
        className="task-search"
        type="search"
        aria-label="搜索任务"
        placeholder="搜索任务..."
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
        }}
      />

      <div className="task-filters">
        {filters.map((item) => (
          <button
            key={item.value}
            className={
              filter === item.value ? "active" : ""
            }
            aria-pressed={filter === item.value}
            onClick={() => setFilter(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <p className="dashboard-error" role="alert">
          {error}
        </p>
      )}

      {mutationError && (
        <p className="dashboard-error" role="alert">
          {mutationError}
        </p>
      )}

      {(loading || pending || busy) && (
        <p className="dashboard-loading" role="status">
          正在同步任务...
        </p>
      )}

      <div className="dashboard-task-list">
        {!loading &&
          !error &&
          visibleTasks.length === 0 && (
            <div className="dashboard-empty">
              <strong>暂无任务</strong>
              <p>试试其他筛选条件，或添加新任务。</p>
            </div>
          )}

        {visibleTasks.map((task) => {
          const subtasks = task.subtasks ?? [];

          const subCompleted = subtasks.filter(
            (item) => item.done
          ).length;

          const subProgress = subtasks.length
            ? Math.round(
                (subCompleted / subtasks.length) * 100
              )
            : 0;

          return (
            <article
              key={task.id}
              className={[
                "dashboard-task",
                task.done ? "task-completed" : "",
                isOverdue(task) ? "task-overdue" : "",
              ].join(" ")}
            >
              <div className="task-title-row">
                <label>
                  <input
                    type="checkbox"
                    checked={task.done}
                    disabled={pending || busy || loading}
                    onChange={() => {
                      void toggleTask(task);
                    }}
                  />

                  <span className="task-title">
                    {task.title}
                  </span>
                </label>

                {task.done && (
                  <span className="status-label">
                    已完成
                  </span>
                )}
              </div>

              <div className="task-meta">
                {task.priority && (
                  <span
                    className={`priority-label priority-${task.priority}`}
                  >
                    {priorityLabels[task.priority]}优先级
                  </span>
                )}

                {task.workload && (
                  <span className="workload-label">
                    工作量：{workloadLabels[task.workload]}
                  </span>
                )}

                {task.dueDate && (
                  <span
                    className={
                      isOverdue(task)
                        ? "deadline-label deadline-overdue"
                        : "deadline-label"
                    }
                  >
                    {isOverdue(task)
                      ? "已逾期"
                      : "截止"}：{task.dueDate}
                  </span>
                )}
              </div>

              {subtasks.length > 0 && (
                <div className="subtask-section">
                  <div className="progress-heading">
                    <span>子任务进度</span>

                    <strong>
                      {subCompleted}/{subtasks.length}
                    </strong>
                  </div>

                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label="子任务完成进度"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={subProgress}
                  >
                    <div
                      className="progress-fill"
                      style={{
                        width: `${subProgress}%`,
                      }}
                    />
                  </div>

                  {subtasks.map((item, index) => (
                    <div
                      key={index}
                      className={
                        item.done
                          ? "subtask-item subtask-completed"
                          : "subtask-item"
                      }
                    >
                      <span>
                        {item.done ? "✓" : "○"}
                      </span>
                      {item.title}
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </aside>
  );
}
