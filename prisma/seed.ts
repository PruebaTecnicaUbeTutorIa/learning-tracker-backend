import { prisma } from '../src/database/prisma.js';
import { AssessmentType } from '../src/generated/prisma/client.js';

const studentNames = [
  ['Valentina', 'Navarro'],
  ['Mateo', 'Roldán'],
  ['Lucía', 'Benítez'],
  ['Santiago', 'Ferreyra'],
  ['Camila', 'Duarte'],
  ['Nicolás', 'Vera'],
  ['Sofía', 'Cabrera'],
  ['Julián', 'Pereyra'],
  ['Martina', 'Luna'],
  ['Tomás', 'Ibáñez'],
] as const;

const topicData = [
  ['Variables y tipos de datos', 'Declaración de variables y uso de tipos de datos primitivos.'],
  ['Operadores', 'Uso de operadores aritméticos, lógicos y de comparación.'],
  ['Estructuras condicionales', 'Toma de decisiones mediante condiciones y ramas de ejecución.'],
  [
    'Estructuras repetitivas',
    'Repetición de instrucciones mediante ciclos y condiciones de corte.',
  ],
  ['Funciones', 'Definición y reutilización de funciones con parámetros y valores de retorno.'],
] as const;

const scores = [80, 0, 100, 60, 45, 92, 55, 73, 88, 35];
const assessmentTypes = [
  AssessmentType.DIAGNOSTIC,
  AssessmentType.PRACTICE,
  AssessmentType.REINFORCEMENT,
];

function fixedId(prefix: number, sequence: number): string {
  return `${prefix}0000000-0000-4000-8000-${String(sequence).padStart(12, '0')}`;
}

async function seed(): Promise<void> {
  const students = studentNames.map(([firstName, lastName], index) => {
    const createdAt = new Date(Date.UTC(2026, 0, 5 + index, 10));
    return {
      id: fixedId(1, index + 1),
      firstName,
      lastName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`,
      createdAt,
      updatedAt: createdAt,
    };
  });

  const topics = topicData.map(([name, description], index) => {
    const createdAt = new Date(Date.UTC(2026, 0, 1 + index, 9));
    return {
      id: fixedId(2, index + 1),
      name,
      description,
      createdAt,
      updatedAt: createdAt,
    };
  });

  for (const student of students) {
    await prisma.student.upsert({ where: { id: student.id }, update: {}, create: student });
  }

  for (const topic of topics) {
    await prisma.topic.upsert({ where: { id: topic.id }, update: {}, create: topic });
  }

  let assessmentIndex = 0;
  for (let studentIndex = 0; studentIndex < students.length; studentIndex += 1) {
    const offset = studentIndex % topics.length;
    const topicIndexes = [0, 1, 2, 3].map((value) => (value + offset) % topics.length);
    topicIndexes.push(topicIndexes[0] ?? 0);

    for (const topicIndex of topicIndexes) {
      const createdAt = new Date(Date.UTC(2026, 1, 1 + assessmentIndex, 10 + studentIndex));
      const assessment = {
        id: fixedId(3, assessmentIndex + 1),
        studentId: students[studentIndex]?.id ?? fixedId(1, 1),
        topicId: topics[topicIndex]?.id ?? fixedId(2, 1),
        score: scores[(assessmentIndex + studentIndex * 3) % scores.length] ?? 0,
        type:
          assessmentTypes[assessmentIndex % assessmentTypes.length] ?? AssessmentType.DIAGNOSTIC,
        createdAt,
        updatedAt: createdAt,
      };
      await prisma.assessment.upsert({
        where: { id: assessment.id },
        update: {},
        create: assessment,
      });
      assessmentIndex += 1;
    }
  }

  console.log(
    `Seed completed: ${students.length} students, ${topics.length} topics, ${assessmentIndex} assessments.`,
  );
}

try {
  await seed();
} finally {
  await prisma.$disconnect();
}
