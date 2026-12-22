# Example: a short question in a temporary chat

Input, run on 2026-12-22 (the credits include another call made at the same time):

```bash
python3 scripts/gemini_web.py --model helio --effort medium \
  --prompt "In three short bullets, say when a mutex is the right tool and when a semaphore is."
```

Exit code: 0. Output, unedited (stderr first, then stdout):

```text
gemini_web: session from edge
gemini_web: answered by 'Helium Medium', 13.8s, 5h credits 2008->1992

- **Mutex (mutual exclusion):** Use when only one thread should access a shared resource or critical section at a time, and the thread that acquires the lock must be the same one to release it.
- **Counting semaphore:** Use when you need to limit concurrent access to a fixed pool of $N$ identical resources, such as database connections or rate-limited worker slots.
- **Signaling (binary semaphore):** Use when one thread needs to notify another that an event occurred or work is ready, since a semaphore has no ownership requirement and can be released by a different thread than the one that acquired it.
```
