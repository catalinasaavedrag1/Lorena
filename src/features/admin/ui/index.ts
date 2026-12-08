/**
 * Kit de interfaz del panel de administración (reutilizable por todas las secciones).
 *
 * import { AdminPage, DataTable, StatTile, … } from "@/features/admin/ui";
 */
export { AdminPage, AdminBreadcrumbs, Panel, type Crumb } from "./admin-page";
export { DataTable, applyTable, type DataColumn, type DataFilter, type DataTableProps, type SortState } from "./data-table";
export { FilterBar, SearchField, ChipGroup, SelectFilter, type FilterControl, type FilterOption } from "./filter-bar";
export { StatTile } from "./stat-tile";
export { FormSection, FullRow } from "./form-section";
export { KeyValueList, type KeyValueItem } from "./key-value-list";
export { StatusBadge, ActiveBadge } from "./status-badge";
export { ConfirmDelete } from "./confirm-delete";
export { ListEditor, MultiPicker, ColorField, ReorderButtons, SaveBar, MiniField, moveItem, isHex, adminInputClass, type PickerOption } from "./editors";
