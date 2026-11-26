# 提交说明

可以写任何内容，以下内容仅供参考。
Mandatory features:
- Create, view, complete and delete tasks through Chinese conversations.
- Save tasks in a local JSON file.
- Keep task information after refreshing the page.
Additional features:
- Create multiple tasks in a single message.
- Understand relative dates such as today, tomorrow and the day after tomorrow.
- Set task deadlines, priorities and workload.
- Display today's tasks and overdue tasks.
- Create, add, complete and delete subtasks.
- Ask for clarification when multiple tasks have similar names.
- Provide an interactive dashboard with task statistics and progress bars.
- Search, filter and automatically sort tasks.
- Complete or reopen tasks directly from the dashboard.
- Extend the automated tests from four to nine, with all tests passing.

## 功能列表

实现了哪些功能？
The main engineering decisions behind the project are:
- Function calling: Using function calling allows DeepSeek to understand the user's request and return structured parameters that the application can process.
- TypeScript: Instead of letting the AI directly generate operation results, TypeScript handles the actual task operations.
- Result verification: After creating, updating or deleting a task, the agent checks the stored data again to confirm that the operation was successful.
- Zod validation: This prevents invalid information, such as incorrect dates, empty titles or unsupported priority values, from being saved.
- JSON storage: Since this is a relatively small, local application, using JSON is simple and avoids introducing an unnecessary database.
- React dashboard: The dashboard allows users to manage and view their tasks without having to ask the chatbot every time.
The main idea is to separate the AI's understanding of the user's request from the actual execution of that request. This makes the application more reliable.

## 工程决策

实现过程中遇到了哪些需求模糊的情景？是怎么处理的？为什么这么处理？
During development, you encountered several problems.

False success messages

For the first version, DeepSeek was returning false notifications regarding the successful creation of a task despite its absence from the actual task list. This problem occurred for the Python assignment and the room cleaning task.

The solution involved mandatory function calling and creation of confirmations based on verified backend result, not the model's answer.

Task name ambiguity

In case there were tasks such as "Buy an iPhone" and "Buy apples", then notification about the successful purchase of apples could refer to both tasks.

In the new version, multiple similar tasks are identified and the user is prompted to specify the task before any action is made.

Subtask validation

As part of the first subtask experiment, the backend returned a rejection. Additional tests of the API and logging of errors helped narrow the source of the issue. After verifying the schema and resetting the server, subtask creation went well.

The source of the rejection has not been precisely determined.

Invalid input

Automated tests were added to check invalid dates, empty task titles, duplicated subtasks, priority values out of range and non-existent tasks. All nine automated tests passed.
## 边界情况

考虑了哪些边界情况？是怎么处理的？有没有没有处理的边界情况？
Although the current application works, there are still several areas that could be improved.
- Replace JSON storage with SQLite or another database to support larger amounts of data.
- Add user authentication so different users can manage their own tasks.
- Support specific deadline times and automatic task reminders.
- Improve task matching and understanding of conversation history.
- Allow users to edit and complete subtasks directly from the dashboard.
- Add more automated tests for AI intent recognition and frontend interactions.
- Optimize DeepSeek response times and token consumption.
- Improve error messages and support more complex user requests.
The current version is designed for local, single-user task management. With additional development time, it could become a more complete personal productivity application.

## 优化空间

现在你实现的智能体有哪些不足？未来打算怎么做？
Be clear about the use of AI in the development process. AI has been used in generating the code, making suggestions, debugging and documentation. You have configured the development environment, made the changes and tested the software, analyzed the issues and uploaded the project to GitHub.