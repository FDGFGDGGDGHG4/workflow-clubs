export const roles = ['Client', 'Operator', 'Agent', 'Admin'] as const
export type Role = typeof roles[number]
export const statuses = ['Новая', 'Назначена', 'В работе', 'Ожидает ответа', 'Решена', 'Закрыта'] as const
export type RequestStatus = typeof statuses[number]
export const priorities = ['Критический', 'Высокий', 'Обычный', 'Низкий'] as const
export type Priority = typeof priorities[number]
export const transitions: Record<RequestStatus, readonly RequestStatus[]> = {
  'Новая': ['Назначена'],
  'Назначена': ['В работе'],
  'В работе': ['Ожидает ответа', 'Решена'],
  'Ожидает ответа': ['В работе'],
  'Решена': ['В работе', 'Закрыта'],
  'Закрыта': [],
}
export const roleLabels: Record<Role, string> = { Client: 'Клиент', Operator: 'Оператор', Agent: 'Исполнитель', Admin: 'Администратор' }
export interface SessionUser { id: string; name: string; email: string; role: Role; customerId: string | null }
