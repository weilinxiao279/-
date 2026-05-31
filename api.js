const API = {
  baseURL: '/api',

  async request(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    const token = localStorage.getItem('token');
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const options = { method, headers };
    if (body !== undefined) options.body = JSON.stringify(body);

    const res = await fetch(`${this.baseURL}${path}`, options);
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.reload();
      }
      throw new Error(data.detail || `请求失败 (${res.status})`);
    }
    return data;
  },

  // exam CRUD
  getExams()                  { return this.request('GET', '/exams'); },
  getExam(id)                 { return this.request('GET', `/exams/${id}`); },
  createExam(data)            { return this.request('POST', '/exams', data); },
  updateExam(id, data)        { return this.request('PUT', `/exams/${id}`, data); },
  deleteExam(id)              { return this.request('DELETE', `/exams/${id}`); },
  toggleCompleted(id)         { return this.request('PATCH', `/exams/${id}/toggle-completed`); },
  togglePinned(id)            { return this.request('PATCH', `/exams/${id}/toggle-pinned`); },

  // auth
  login(username, password)   { return this.request('POST', '/auth/login', { username, password }); },
  register(username, password, avatar, major){ return this.request('POST', '/auth/register', { username, password, avatar, major }); },
  me()                        { return this.request('GET', '/auth/me'); },
  updateProfile(data)         { return this.request('PATCH', '/auth/profile', data); },

  // locations
  getLocations()              { return this.request('GET', '/locations'); },
  createLocation(name)        { return this.request('POST', '/locations', { name }); },
  deleteLocation(id)          { return this.request('DELETE', `/locations/${id}`); },

  // tasks
  getTasks(examId)            { return this.request('GET', `/exams/${examId}/tasks`); },
  createTask(examId, content) { return this.request('POST', `/exams/${examId}/tasks`, { content }); },
  toggleTask(id)              { return this.request('PATCH', `/tasks/${id}/toggle`); },
  deleteTask(id)              { return this.request('DELETE', `/tasks/${id}`); },
};
