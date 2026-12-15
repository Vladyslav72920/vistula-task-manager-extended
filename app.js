let config = null
let tasks = []
let editingId = null

const $ = id => document.getElementById(id)

function showMessage(text, isError = false) {
	const el = $('status-message')
	el.textContent = text
	el.className = isError ? 'error' : ''
}

function buildHeaders(extra = {}) {
	const headers = {
		apikey: config.supabasePublishableKey,
		'Content-Type': 'application/json',
		...extra,
	}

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

async function run(action, okMessage) {
	try {
		await action()
		showMessage(okMessage)
	} catch (error) {
		showMessage('Error: ' + error.message, true)
	}
}

async function loadTasks() {
	tasks = await api('tasks?select=*&order=id')
	renderTasks()
}

function button(text, className, onClick) {
	const b = document.createElement('button')
	b.textContent = text
	b.className = className
	b.addEventListener('click', onClick)
	return b
}

// Случайный пастельный цвет для новой задачи
function randomColor() {
	const hue = Math.floor(Math.random() * 360)
	return 'hsl(' + hue + ', 70%, 85%)'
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
		if (task.color) item.style.backgroundColor = task.color

		const title = document.createElement('strong')
		title.className = 'task-title'
		title.textContent = task.title

		const status = document.createElement('span')
		status.className = 'task-status'
		status.textContent = ' ' + (task.completed ? 'Completed' : 'Incomplete')

		const description = document.createElement('div')
		description.className = 'task-description'
		description.textContent = task.description || ''

		item.append(
			title,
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

function toggleTask(task) {
	return run(async () => {
		await api('tasks?id=eq.' + task.id, {
			method: 'PATCH',
			body: JSON.stringify({ completed: !task.completed }),
		})
		await loadTasks()
	}, 'Task updated')
}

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
	$('task-submit').textContent = 'Save changes'
	$('task-title').focus()
}

function resetForm() {
	editingId = null
	$('task-form').reset()
	$('task-submit').textContent = 'Add task'
}

$('task-form').addEventListener('submit', event => {
	event.preventDefault()
	const body = {
		title: $('task-title').value.trim(),
		description: $('task-description').value.trim() || null,
	}
	const wasEditing = editingId !== null
	run(
		async () => {
			if (wasEditing) {
				await api('tasks?id=eq.' + editingId, {
					method: 'PATCH',
					body: JSON.stringify(body),
				})
			} else {
				body.color = randomColor()
				await api('tasks', { method: 'POST', body: JSON.stringify(body) })
			}
			resetForm()
			await loadTasks()
		},
		wasEditing ? 'Task saved' : 'Task created',
	)
})

async function init() {
	try {
		config = await (await fetch('config.json')).json()
		await loadTasks()
	} catch (error) {
		showMessage('Error: ' + error.message, true)
	}
}
init()
