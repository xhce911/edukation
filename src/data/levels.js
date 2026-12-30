// Academic difficulty + grade model.
//
// - `level`  = difficulty of the material: Principiante | Intermedio | Experto
// - `grades` = array of grades the material applies to (Kínder..Preparatoria).
//              Empty/absent + `multigrade: true` means it applies to all grades.
export const DIFFICULTY_LEVELS = ['Principiante', 'Intermedio', 'Experto'];

export const GRADE_GROUPS = [
  {
    id: 'kinder',
    label: 'Kínder',
    icon: 'child_care',
    grades: ['Kínder 1º', 'Kínder 2º', 'Kínder 3º'],
  },
  {
    id: 'primaria',
    label: 'Primaria',
    icon: 'eco',
    grades: ['Primaria 1º', 'Primaria 2º', 'Primaria 3º', 'Primaria 4º', 'Primaria 5º', 'Primaria 6º'],
  },
  {
    id: 'secundaria',
    label: 'Secundaria',
    icon: 'school',
    grades: ['Secundaria 1º', 'Secundaria 2º', 'Secundaria 3º'],
  },
  {
    id: 'preparatoria',
    label: 'Preparatoria',
    icon: 'menu_book',
    grades: ['Preparatoria 1º', 'Preparatoria 2º', 'Preparatoria 3º'],
  },
];

export const ALL_GRADES = GRADE_GROUPS.flatMap((g) => g.grades);

export function gradeGroup(grade) {
  return GRADE_GROUPS.find((g) => g.grades.includes(grade)) || null;
}

// A material applies to a grade when it is marked multigrade, has an empty
// grade list (implicit multigrade), or explicitly includes the grade.
export function appliesToGrade(m, grade) {
  if (m?.multigrade) return true;
  const grades = m?.grades;
  if (!Array.isArray(grades) || grades.length === 0) return true;
  return grades.includes(grade);
}

// Lozenge appearance per difficulty level.
export function levelAppearance(level) {
  switch (level) {
    case 'Principiante':
      return 'inprogress';
    case 'Experto':
      return 'moved';
    default:
      return 'default';
  }
}

// Readable grades summary for a material.
export function gradesLabel(m) {
  if (!m) return '';
  if (m.multigrade) return 'Multigrado';
  if (Array.isArray(m.grades) && m.grades.length) return m.grades.join(', ');
  return 'Multigrado';
}