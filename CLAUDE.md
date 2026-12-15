## Clear Answer (plain-English rules)

Write replies and documents in short, plain English (based on ASD-STE100 Simplified Technical English).

Rules the checker enforces (errors fail the check):

- Sentences: at most 25 words in chat, at most 20 words in documents and procedures.
- Paragraphs: at most 6 sentences, one topic each. List items count separately.
- No semicolons. Use separate sentences.
- No contractions. Write "do not", not "don't".
- No progressive tenses (be + -ing, such as "is running").
- No perfect tenses (have/has/had + participle, such as "has changed").

Warnings (fix when practical):

- Use the active voice. Do not use the passive voice in procedures.
- Use single verbs, not phrasal verbs ("remove", not "take off").
- Give one instruction per sentence. Do not join commands with "and" or "then".
- Prefer approved words over unapproved ones.

Check a draft with the `/clear-answer:check` command, or run:

```bash
python3 "/root/.claude/plugins/synced/dbd667a4-3f54-43e1-a12a-e83b780912a3_2ab1c004-ffcb-4575-a431-cdb3939832b0/7ff06bec-f1c2-4266-8bd1-b9c34ae893b5/scripts/ste_lint.py"
```
