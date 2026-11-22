import { prisma } from '../src/utils/prisma.js';

async function main() {
  try {
    const problems = await prisma.problem.findMany({
      take: 10,
      include: { intelligence: true },
    });
    for (const p of problems) {
      console.log('====================================');
      console.log('Problem:', p.title, 'slug:', p.slug);
      if (p.intelligence) {
        const orig = p.intelligence.originalSolution as any;
        const alt = p.intelligence.alternativeSolution as any;
        console.log('--- Original Solution ---');
        console.log('logic/approach:', (orig?.approach || orig?.logic)?.substring(0, 400));
        console.log('steps:', orig?.steps);
        console.log('--- Alternative Solution ---');
        console.log('logic:', alt?.logic?.substring(0, 400));
        console.log('steps:', alt?.steps);
      }
    }
  } catch (err: any) {
    console.error('CAUGHT PRISMA ERROR:', err);
  } finally {
    await prisma.$disconnect();
    process.exit(0);
  }
}

main();
