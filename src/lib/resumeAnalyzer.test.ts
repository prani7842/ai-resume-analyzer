import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeResumeAgainstJob,
  computeTfIdfCosineSimilarity,
  extractSkillsFromText,
  extractYearsExperience,
  getScoreTier,
} from './resumeAnalyzer';

test('extractSkillsFromText avoids false substring matches (Java vs JavaScript)', () => {
  const skills = extractSkillsFromText('Built web apps with JavaScript, TypeScript, and React.');
  const names = skills.map((s) => s.name);
  assert.ok(names.includes('JavaScript'));
  assert.ok(names.includes('TypeScript'));
  assert.ok(names.includes('React'));
  assert.ok(!names.includes('Java'), 'Java must not match inside JavaScript');
});

test('extractSkillsFromText matches aliases and punctuation skills (C++, Node.js, Scikit-learn)', () => {
  const skills = extractSkillsFromText(
    'Developed services in C++ and Node.js. Trained models using sklearn and PostgreSQL via CI/CD pipelines.'
  );
  const names = skills.map((s) => s.name);
  assert.ok(names.includes('C++'));
  assert.ok(names.includes('Node.js'));
  assert.ok(names.includes('Scikit-learn'));
  assert.ok(names.includes('PostgreSQL'));
  assert.ok(names.includes('CI/CD'));
});

test('computeTfIdfCosineSimilarity returns ~1 for identical text and ~0 for disjoint text', () => {
  const doc = 'Python machine learning scikit-learn pandas numpy nlp tf-idf cosine similarity';
  const same = computeTfIdfCosineSimilarity(doc, doc);
  const diff = computeTfIdfCosineSimilarity(doc, 'bakery pastry oven flour sourdough frosting');
  assert.ok(same.cosineSimilarity > 0.99, `Expected near 1, got ${same.cosineSimilarity}`);
  assert.equal(diff.cosineSimilarity, 0);
});

test('extractYearsExperience parses common experience phrases', () => {
  assert.equal(extractYearsExperience('5+ years of experience building APIs'), 5);
  assert.equal(extractYearsExperience('Requires 3 years of relevant experience in ML'), 3);
  assert.equal(extractYearsExperience('Fresh graduate seeking internship'), null);
});

test('getScoreTier maps score bands accurately', () => {
  assert.equal(getScoreTier(25).label, 'Low Match');
  assert.equal(getScoreTier(52).label, 'Needs Improvement');
  assert.equal(getScoreTier(72).label, 'Good Match');
  assert.equal(getScoreTier(88).label, 'Strong Match');
});

test('analyzeResumeAgainstJob computes dynamic weighted score and honest missing skills', () => {
  const resumeText = `
    Summary
    Software engineer with 4+ years of experience building Python and React applications.
    Skills
    Python, React, SQL, PostgreSQL, Docker, Git, Pandas, Scikit-learn, REST APIs, Problem Solving
    Experience
    Built data ingestion pipelines that reduced processing time by 42% for 120,000 daily users.
    Implemented automated testing with pytest and improved query speed by 35%.
    Projects
    Created an NLP document matcher using TF-IDF and cosine similarity in Streamlit.
    Education
    Bachelor of Science in Computer Science
  `;

  const jdText = `
    We are seeking a Machine Learning Engineer with 3+ years of experience.
    Required skills: Python, SQL, PostgreSQL, Scikit-learn, Pandas, Docker, Kubernetes, AWS, FastAPI, NLP, Terraform.
    Strong communication and problem solving skills required.
    Bachelor's degree in Computer Science or equivalent preferred.
  `;

  const result = analyzeResumeAgainstJob({
    resumeText,
    jobDescriptionText: jdText,
    fileName: 'sample_resume.pdf',
    fileSizeBytes: 42000,
    fileType: 'PDF',
  });

  // Verify matched vs missing never overlap and never assume missing skills exist
  const matchedNames = new Set(result.matchedSkills.map((s) => s.name));
  const missingNames = new Set(result.missingSkills.map((s) => s.name));

  assert.ok(matchedNames.has('Python'));
  assert.ok(matchedNames.has('Scikit-learn'));
  assert.ok(matchedNames.has('NLP'));
  assert.ok(missingNames.has('Kubernetes'));
  assert.ok(missingNames.has('AWS'));
  assert.ok(missingNames.has('Terraform'));

  for (const name of missingNames) {
    assert.ok(!matchedNames.has(name), `Skill ${name} cannot be both matched and missing`);
  }

  // Verify score math matches weighted contributions
  const expectedSum = Math.round(
    result.breakdown.skillsContribution +
      result.breakdown.keywordsContribution +
      result.breakdown.experienceContribution
  );
  assert.equal(result.atsScore, expectedSum);
  assert.ok(result.atsScore >= 40 && result.atsScore <= 95);

  // Verify all 7 suggestion categories exist
  const categories = new Set(result.suggestions.map((s) => s.category));
  assert.equal(categories.size, 7);
});

test('stronger matching resume scores strictly higher than unrelated resume', () => {
  const jd = 'Looking for a Python Machine Learning Engineer skilled in Pandas, NumPy, Scikit-learn, NLP, FastAPI, Docker, and SQL.';
  const strongResume = `
    Summary: ML Engineer with 5+ years of experience.
    Skills: Python, Pandas, NumPy, Scikit-learn, NLP, FastAPI, Docker, SQL, TF-IDF.
    Experience: Deployed FastAPI ML models with Docker improving precision by 18%.
    Education: Master's in Data Science.
  `;
  const weakResume = `
    Summary: Retail store supervisor with 2 years of experience.
    Skills: Scheduling, inventory tracking, customer checkout, merchandising.
    Experience: Managed weekly shift rosters and restocked showroom shelves.
  `;

  const strongResult = analyzeResumeAgainstJob({
    resumeText: strongResume,
    jobDescriptionText: jd,
    fileName: 'strong.pdf',
    fileSizeBytes: 12000,
    fileType: 'PDF',
  });
  const weakResult = analyzeResumeAgainstJob({
    resumeText: weakResume,
    jobDescriptionText: jd,
    fileName: 'weak.pdf',
    fileSizeBytes: 12000,
    fileType: 'PDF',
  });

  assert.ok(
    strongResult.atsScore > weakResult.atsScore + 30,
    `Expected strong (${strongResult.atsScore}) to far exceed weak (${weakResult.atsScore})`
  );
});

test('recognizes Bachelor of Science and filters noisy one-off bigrams/digits', () => {
  const result = analyzeResumeAgainstJob({
    resumeText: 'Summary: Engineer with 4+ years of experience. Education: Bachelor of Science in Computer Science.',
    jobDescriptionText: 'We are hiring a Python engineer with 3+ years of experience. AWS FastAPI Docker required. Bachelor\'s degree preferred.',
    fileName: 'degree_check.pdf',
    fileSizeBytes: 5000,
    fileType: 'PDF',
  });

  assert.ok(result.resumeStats.detectedDegrees.includes("Bachelor's Degree"));
  assert.ok(result.resumeStats.requiredDegrees.includes("Bachelor's Degree"));
  assert.ok(!result.missingKeywords.includes('hiring'));
  assert.ok(!result.missingKeywords.includes('3+ python'));
  assert.ok(!result.missingKeywords.includes('aws fastapi'));
});
