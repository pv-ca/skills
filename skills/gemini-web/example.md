# Example: a short question in a temporary chat

Input, run on 2026-12-20 (the call used 2 credits):

```bash
python3 scripts/gemini_web.py --model helio --effort medium \
  --prompt "In three short bullets, say when a mutex is the right tool and when a semaphore is."
```

Exit code: 0. Output, unedited (stderr first, then stdout):

```text
gemini_web: session from edge
gemini_web: model label not checked: no verified label exists for model 'helio'
gemini_web: answered, 6.8s, 5h credits 1920->1918

* **Use a mutex for exclusive ownership of a single resource:** It locks a shared variable or critical section so only one thread accesses it at a time, and only the thread that locked it can unlock it.
* **Use a counting semaphore to cap concurrent capacity:** It controls access to a pool of identical resources (like a 10-connection database pool) by allowing up to *N* threads inside simultaneously.
* **Use a binary semaphore for cross-thread signaling:** When one thread must wait for another thread or interrupt handler to finish an event before proceeding, a semaphore decouples locking from unlocking across different threads.

<FollowUp label="Want me to compare how priority inversion affects mutexes versus semaphores?" query="Compare how priority inversion affects mutexes versus semaphores, and explain how priority inheritance solves it."/>
```
