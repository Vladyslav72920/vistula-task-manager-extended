# vistula-task-manager-extended

**Student ID:** 72920

**Application:** https://vladyslav72920.github.io/vistula-task-manager-extended/

**Statistics page:** https://vladyslav72920.github.io/vistula-task-manager-extended/statistics.html

**info.json:** https://vladyslav72920.github.io/vistula-task-manager-extended/info.json

Extended Task Manager built with HTML, CSS, JavaScript, Supabase (PostgreSQL + REST API) and GitHub Pages.

## Features

- display, create, edit and delete tasks
- mark tasks as completed or incomplete
- display and create categories
- assign and change the category of a task
- category name displayed next to each task
- filter tasks by category and by completion status
- statistics page with a Refresh Statistics button

## Database structure

### categories

| Column | Type | Requirements |
|--------|------|--------------|
| id | BIGINT | Primary key, generated automatically |
| name | TEXT | Required |

### tasks

| Column | Type | Requirements |
|--------|------|--------------|
| id | BIGINT | Primary key, generated automatically |
| title | TEXT | Required |
| description | TEXT | Optional |
| completed | BOOLEAN | Default false |
| category_id | BIGINT | Foreign key referencing categories.id |

The full SQL is in `database.sql`.

## Relationship between tasks and categories

One-to-many relationship. Each task belongs to one category through the foreign key `tasks.category_id`, which references `categories.id`. Each category can contain many tasks.

## Security

Row Level Security is enabled on both tables. Policies and GRANT privileges for the `anon` role are defined in `database.sql`. Only the public anon key is used in `config.json`.

## Example REST API requests

Base URL: `https://cdabxcjyrneuqtlekbes.supabase.co/rest/v1`

Every request needs the headers `apikey: ANON_KEY` and `Authorization: Bearer ANON_KEY`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /categories?select=* | Retrieve all categories |
| POST | /categories | Create a category |
| GET | /tasks?select=*,categories(name) | Retrieve tasks with category names |
| GET | /tasks?category_id=eq.1 | Retrieve tasks from category 1 |
| GET | /tasks?completed=eq.false | Retrieve incomplete tasks |
| PATCH | /tasks?id=eq.1 | Update task 1, including its category |

Example POST body for `/categories`:

```json
{ "name": "University" }
```

Example PATCH body for `/tasks?id=eq.1`:

```json
{ "category_id": 2 }
```

## Pull Requests

- Partner's PR into this repository: https://github.com/Vladyslav72920/vistula-task-manager-extended/pull/1
- My PR into partner's repository: https://github.com/venya72348/vistula-task-manager-extended/pull/1