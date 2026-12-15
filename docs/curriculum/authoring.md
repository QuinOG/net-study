# Curriculum authoring plan

## Current lesson review

The repository contains seven markdown lessons in `public/modules`, covering introductory networking and routing and switching. The catalog lists those seven lessons. The current set does not include A+, Network+, or Security+ labels, so map lessons to the intended exam objectives before expanding them. Treat exam alignment as a content requirement, not a claim that the lessons reproduce an exam.

The first lesson, `module1_lesson1.md`, has a useful starting definition and a clear novice topic. Its opening then grows into broad claims about networks changing business, education, and society. Those paragraphs repeat ideas such as sharing, communication, and collaboration without giving the learner a concrete network to reason about. The hands-on section also contains a stray instruction under the home network example: "You'll better understand the flow of data in your personal network." The lesson promises a 20 to 25 minute read, but the page includes long lists, multiple examples, command guidance, and three knowledge checks. Review length against actual reading and activity time.

Other lessons use repeated structures with lengthy explanations and hands-on sections. This gives authors a consistent place for concepts and practice, but some pages have very long answer keys. The VLAN knowledge check's third answer is an essay with a recommendation, several reasons, and implementation caveats. That answer can teach the topic, but it is hard to review as a quiz response. Split it into focused questions and provide concise feedback that explains the decision rule.

## Human rewrite example

This rewrite uses the original lesson's opening idea, but gives the learner a small example and precise terms.

### What is a computer network?

A computer network connects devices so they can exchange data or share resources. A home Wi-Fi network is one example. A laptop and a printer join the same local network, so the laptop can send a document to the printer without a cable between them.

Devices can connect through Ethernet cables or Wi-Fi. A switch forwards traffic between devices on the same local network. A router forwards traffic between different networks, such as your home network and the internet.

Keep these terms separate:

- A **network** is the connected system of devices and links.
- A **resource** is something devices share, such as a printer, file server, or internet connection.
- **Communication** is the exchange of data between devices.

For example, when you print from a laptop, the laptop sends the document across the network. The printer receives the data and prints it. The network carries the data. It does not make the laptop's processor faster.

**Quick check:** A laptop sends a file to a network printer. What does the network provide?

**Answer:** A path for the laptop and printer to exchange data. The printer is the shared resource.

## Quiz review guidance

The introductory lesson's first multiple choice question checks the stated purpose of a network. Its distractors are distinct, and the answer is easy to verify. The second question asks what is "NOT typically shared" and marks CPU processing power as the answer. The qualifier "in most basic networks" makes this depend on scope. Distributed computing is introduced earlier, so learners can reasonably challenge the answer. Rewrite it to test a specific concept or state that the question concerns ordinary home and office networks.

The third question asks how networks changed work, then accepts a broad list of benefits. It checks recall less clearly than the first two and has an answer too open-ended for consistent review. Ask for one concrete example and assess that example against a short rubric.

The VLAN lesson's first item tests the core function. The second asks which choice is not a standard VLAN method; "routing-based VLANs" is conspicuously unlike the other options, so it can be answered by elimination. Replace it with plausible misconceptions. The third item combines comparison, recommendation, security, deployment, and exceptions in one prompt, while its key is much longer than the lesson's other answers. Break it into separate items, then make feedback explain why a condition changes the recommendation.

For each quiz item, authors should:

- Tie it to a stated lesson objective and one identifiable skill.
- Use one clear task and remove qualifiers that are not taught or defined.
- Make distractors plausible, parallel in form, and wrong for a specific reason.
- Give a concise answer explanation that teaches the relevant rule, not a mini-essay.
- Use scenario questions to test decisions, and keep multi-step scenarios short enough to review.
- Check that the answer key agrees with the lesson and that no other option is defensible.

## Batch plan for Luna

Use Luna to refine existing material and draft future lessons. Keep production lesson files unchanged during this planning pass. Work in reviewable batches, with a human content review between batches.

1. **Inventory and map.** For each existing lesson, record its audience, prerequisites, measurable objectives, concepts, activities, quiz items, source references, and approximate learner time. Map each objective to the relevant A+, Network+, or Security+ exam objective set selected by the curriculum owner. Mark gaps and out-of-scope material. Do not infer alignment from a lesson title.
2. **Refine the existing seven lessons.** Rewrite for a novice who needs accurate definitions, a concrete example, then a short application task. Remove repeated claims, fix malformed or stray instructions, and replace unsupported assertions with sourced explanations or remove them. Preserve useful practice. Propose changes in a review document or patch for approval; do not overwrite production lessons until reviewed.
3. **Review quizzes.** Audit every existing question for objective coverage, ambiguity, plausible distractors, answer-key accuracy, and feedback quality. Flag questions where the key depends on an unstated assumption. Produce a proposed replacement and a one-sentence rationale for each flagged item.
4. **Draft new lesson outlines.** After the objective map is approved, outline future A+, Network+, and Security+ lessons in small topic batches. Each outline should include audience, prerequisites, objectives, key terms, a realistic scenario, a practice activity, quiz blueprint, and source list. Avoid duplicating concepts across tracks without stating the different depth or context.
5. **Draft and review content by batch.** Generate one coherent topic batch at a time. Include a brief source note for factual claims that depend on vendor guidance, standards, or exam objectives. Have a human reviewer check technical accuracy, teaching sequence, accessibility, and quiz quality before the next batch starts.
6. **Release only after approval.** Once reviewed, move accepted lesson content into the production lesson files in a separate implementation task. Keep the objective map and review notes with the curriculum documentation so future revisions can trace why content changed.

## Lesson quality checklist

- The title, audience, prerequisites, and estimated time match the content.
- Objectives use observable actions such as identify, explain, configure, or troubleshoot.
- Each new term has a correct definition and a concrete example.
- Explanations progress from a small example to a broader case.
- Activities state the setup, learner action, expected result, and safe cleanup where relevant.
- Commands and configuration examples name the platform and explain expected output.
- Quiz questions assess lesson objectives, have defensible keys, and explain the answer briefly.
- Exam mappings cite the objective source and revision used.
- A reader can distinguish required knowledge from optional context.
