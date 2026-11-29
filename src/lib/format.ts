import type { Category, Priority, TicketEventType, TicketStatus, UserRole } from "./api";

const labels = {
  role: { admin: "Skrbnik", technician: "Tehnik" } satisfies Record<UserRole, string>,
  status: {
    OPEN: "Odprto",
    IN_PROGRESS: "V obravnavi",
    RESOLVED: "Rešeno",
  } satisfies Record<TicketStatus, string>,
  priority: { LOW: "Nizka", MEDIUM: "Srednja", HIGH: "Visoka" } satisfies Record<
    Priority,
    string
  >,
  category: {
    MECHANICAL: "Mehanska",
    ELECTRICAL: "Električna",
    SOFTWARE: "Programska",
    OTHER: "Drugo",
  } satisfies Record<Category, string>,
  event: {
    CREATED: "Prijava ustvarjena",
    UPDATED: "Podatki posodobljeni",
    ASSIGNED: "Tehnik dodeljen",
    STATUS_CHANGED: "Status spremenjen",
    DELETED: "Prijava umaknjena",
  } satisfies Record<TicketEventType, string>,
};

export const formatRole = (role: UserRole) => labels.role[role];
export const formatStatus = (status: TicketStatus) => labels.status[status];
export const formatPriority = (priority: Priority) => labels.priority[priority];
export const formatCategory = (category: Category) => labels.category[category];
export const formatEvent = (event: TicketEventType) => labels.event[event];

export const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat("sl-SI", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
