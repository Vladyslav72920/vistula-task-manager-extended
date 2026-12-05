// Task Manager: talks to the Supabase REST API with fetch()
let config = null
let tasks = []
let editingId = null

const $ = id => document.getElementById(id)

function showMessage(text, isError = false) {
	const el = $('status-message')
	el.textContent = text
	el.className = isError ? 'error' : ''
}

// Every request needs the public key in the "apikey" header
function buildHeaders(extra = {}) {
	const headers = {
		apikey: config.supabasePublishableKey,
		'Content-Type': 'application/json',
		...extra,
	}
	// legacy anon keys are JWTs and are also sent as a Bearer token
	if (config.supabasePublishableKey.startsWith('eyJ')) {
		headers.Authorization = 'Bearer ' + config.supabasePublishableKey
	}
	return headers
}

async function api(path, options = {}) {
	const response = await fetch(config.supabaseUrl + '/rest/v1/' + path, {
		...options,
		headers: buildHeaders(options.headers),
	})
	if (!response.ok) {
		throw new Error(response.status + ' ' + (await response.text()))
	}
	const text = await response.text()
	return text ? JSON.parse(text) : null
}

// Runs an action and shows a success or error message
async function run(action, okMessage) {
	try {
		await action()
		showMessage(okMessage)
	} catch (error) {
		showMessage('Error: ' + error.message, true)
	}
}

// ---------- categories ----------
function fillSelect(select, categories, emptyLabel) {
	const previous = select.value
	select.innerHTML = ''
	select.add(new Option(emptyLabel, ''))
	categories.forEach(c => select.add(new Option(c.name, c.id)))
	select.value = previous
}

// GET /categories?select=*
async function loadCategories() {
	const categories = await api('categories?select=*&order=name')
	fillSelect($('task-category'), categories, 'No category')
	fillSelect($('filter-category'), categories, 'All categories')
}

// ---------- tasks ----------
// GET /tasks?select=*,categories(name) plus optional filters
async function loadTasks() {
	let query = 'tasks?select=*,categories(name)&order=id'
	if ($('filter-category').value)
		query += '&category_id=eq.' + $('filter-category').value
	if ($('filter-status').value)
		query += '&completed=eq.' + $('filter-status').value
	tasks = await api(query)
	renderTasks()
}

function button(text, className, onClick) {
	const b = document.createElement('button')
	b.textContent = text
	b.className = className
	b.addEventListener('click', onClick)
	return b
}

function renderTasks() {
	const list = $('task-list')
	list.innerHTML = ''
	if (tasks.length === 0) {
		list.textContent = 'No tasks.'
		return
	}
	tasks.forEach(task => {
		const item = document.createElement('div')
		item.className = 'task-item' + (task.completed ? ' done' : '')
		item.dataset.id = task.id

		const title = document.createElement('strong')
		title.className = 'task-title'
		title.textContent = task.title

		const category = document.createElement('em')
		category.className = 'task-category'
		category.textContent =
			' [' + (task.categories ? task.categories.name : 'No category') + '] '

		const status = document.createElement('span')
		status.className = 'task-status'
		status.textContent = task.completed ? 'Completed' : 'Incomplete'

		const description = document.createElement('div')
		description.className = 'task-description'
		description.textContent = task.description || ''

		item.append(
			title,
			category,
			status,
			description,
			button(
				task.completed ? 'Mark incomplete' : 'Mark completed',
				'toggle-task',
				() => toggleTask(task),
			),
			button('Edit', 'edit-task', () => startEdit(task)),
			button('Delete', 'delete-task', () => deleteTask(task)),
		)
		list.append(item)
	})
}

// PATCH /tasks?id=eq.X  {completed}
function toggleTask(task) {
	return run(async () => {
		await api('tasks?id=eq.' + task.id, {
			method: 'PATCH',
			body: JSON.stringify({ completed: !task.completed }),
		})
		await loadTasks()
	}, 'Task updated')
}

// DELETE /tasks?id=eq.X
function deleteTask(task) {
	if (!confirm('Delete "' + task.title + '"?')) return
	return run(async () => {
		await api('tasks?id=eq.' + task.id, { method: 'DELETE' })
		await loadTasks()
	}, 'Task deleted')
}

function startEdit(task) {
	editingId = task.id
	$('task-title').value = task.title
	$('task-description').value = task.description || ''
	$('task-category').value =
		task.category_id === null ? '' : String(task.category_id)
	$('task-submit').textContent = 'Save changes'
	$('task-cancel').hidden = false
	$('task-title').focus()
}

function resetForm() {
	editingId = null
	$('task-form').reset()
	$('task-submit').textContent = 'Add task'
	$('task-cancel').hidden = true
}

// ---------- events ----------
$('task-form').addEventListener('submit', event => {
	event.preventDefault()
	const body = {
		title: $('task-title').value.trim(),
		description: $('task-description').value.trim() || null,
		category_id: $('task-category').value
			? Number($('task-category').value)
			: null,
	}
	const wasEditing = editingId !== null
	run(
		async () => {
			if (wasEditing) {
				// PATCH /tasks?id=eq.X  (also changes the category)
				await api('tasks?id=eq.' + editingId, {
					method: 'PATCH',
					body: JSON.stringify(body),
				})
			} else {
				// POST /tasks
				await api('tasks', { method: 'POST', body: JSON.stringify(body) })
			}
			resetForm()
			await loadTasks()
		},
		wasEditing ? 'Task saved' : 'Task created',
	)
})

$('task-cancel').addEventListener('click', resetForm)

$('category-form').addEventListener('submit', event => {
	event.preventDefault()
	const name = $('category-name').value.trim()
	run(async () => {
		// POST /categories
		await api('categories', { method: 'POST', body: JSON.stringify({ name }) })
		$('category-form').reset()
		await loadCategories()
	}, 'Category created')
})

$('filter-category').addEventListener('change', () =>
	run(loadTasks, 'Filter applied'),
)
$('filter-status').addEventListener('change', () =>
	run(loadTasks, 'Filter applied'),
)

async function init() {
	try {
		config = await (await fetch('config.json')).json()
		await loadCategories()
		await loadTasks()
	} catch (error) {
		showMessage('Error: ' + error.message, true)
	}
}
init()
