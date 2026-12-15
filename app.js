let config = null
let tasks = []
let users = []
let categories = []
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

function fillSelect(select, items, emptyLabel) {
	const current = select.value
	select.innerHTML = ''
	const empty = document.createElement('option')
	empty.value = ''
	empty.textContent = emptyLabel
	select.append(empty)
	items.forEach(item => {
		const option = document.createElement('option')
		option.value = item.id
		option.textContent = item.name
		select.append(option)
	})
	select.value = current
}

async function loadUsers() {
	users = await api('users?select=*&order=id')
	fillSelect($('task-user'), users, 'No user')
	fillSelect($('filter-user'), users, 'All users')
}

async function loadCategories() {
	categories = await api('categories?select=*&order=id')
	fillSelect($('task-category'), categories, 'No category')
	fillSelect($('filter-category'), categories, 'All categories')
}

async function loadTasks() {
	tasks = await api('tasks?select=*&order=id')
	renderTasks()
	renderStats()
}

function button(text, className, onClick) {
	const b = document.createElement('button')
	b.textContent = text
	b.className = className
	b.addEventListener('click', onClick)
	return b
}

function randomColor() {
	const hue = Math.floor(Math.random() * 360)
	return 'hsl(' + hue + ', 70%, 85%)'
}

function filteredTasks() {
	const category = $('filter-category').value
	const user = $('filter-user').value
	const status = $('filter-status').value
	return tasks.filter(task => {
		if (category && String(task.category_id) !== category) return false
		if (user && String(task.user_id) !== user) return false
		if (status === 'completed' && !task.completed) return false
		if (status === 'incomplete' && task.completed) return false
		return true
	})
}

function renderTasks() {
	const list = $('task-list')
	list.innerHTML = ''
	const visible = filteredTasks()
	if (visible.length === 0) {
		list.textContent = 'No tasks.'
		return
	}
	visible.forEach(task => {
		const item = document.createElement('div')
		item.className = 'task-item' + (task.completed ? ' done' : '')
		item.dataset.id = task.id
		if (task.color) item.style.backgroundColor = task.color

		const owner = users.find(u => u.id === task.user_id)
		const category = categories.find(c => c.id === task.category_id)

		const title = document.createElement('strong')
		title.className = 'task-title'
		title.textContent = task.title

		const status = document.createElement('span')
		status.className = 'task-status'
		status.textContent =
			' ' +
			(task.completed ? 'Completed' : 'Incomplete') +
			(category ? ' · ' + category.name : '') +
			(owner ? ' · ' + owner.name : '')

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

function renderStats() {
	const box = $('stats')
	box.innerHTML = ''
	const done = tasks.filter(t => t.completed).length
	const lines = [
		'Total tasks: ' + tasks.length,
		'Completed: ' + done,
		'Incomplete: ' + (tasks.length - done),
	]
	categories.forEach(c => {
		const count = tasks.filter(t => t.category_id === c.id).length
		lines.push('Category ' + c.name + ': ' + count)
	})
	users.forEach(u => {
		const count = tasks.filter(t => t.user_id === u.id).length
		lines.push('User ' + u.name + ': ' + count)
	})
	lines.forEach(line => {
		const p = document.createElement('div')
		p.textContent = line
		box.append(p)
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
	$('task-category').value = task.category_id || ''
	$('task-user').value = task.user_id || ''
	$('task-submit').textContent = 'Save changes'
	$('task-title').focus()
}

function resetForm() {
	editingId = null
	$('task-form').reset()
	$('task-submit').textContent = 'Add task'
}

$('add-user').addEventListener('click', () => {
	const name = $('user-name').value.trim()
	if (!name) return
	run(async () => {
		await api('users', { method: 'POST', body: JSON.stringify({ name }) })
		$('user-name').value = ''
		await loadUsers()
		renderStats()
	}, 'User created')
})

$('add-category').addEventListener('click', () => {
	const name = $('category-name').value.trim()
	if (!name) return
	run(async () => {
		await api('categories', { method: 'POST', body: JSON.stringify({ name }) })
		$('category-name').value = ''
		await loadCategories()
		renderStats()
	}, 'Category created')
})
;['filter-category', 'filter-user', 'filter-status'].forEach(id => {
	$(id).addEventListener('change', renderTasks)
})

$('task-form').addEventListener('submit', event => {
	event.preventDefault()
	const body = {
		title: $('task-title').value.trim(),
		description: $('task-description').value.trim() || null,
		category_id: $('task-category').value
			? Number($('task-category').value)
			: null,
		user_id: $('task-user').value ? Number($('task-user').value) : null,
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
		await loadUsers()
		await loadCategories()
		await loadTasks()
	} catch (error) {
		showMessage('Error: ' + error.message, true)
	}
}
init()
