# Save Schema Contract

Schema version `1` stores complete `WorldState` snapshots in IndexedDB database
`archipelago-ledger`, table `saves`.

Each record contains:

- stable record ID and kind (`autosave` or `suspend`);
- world revision and creation timestamp;
- completion marker;
- SHA-256 checksum of the snapshot JSON;
- the schema-, simulation-, and content-versioned snapshot.

Autosave writes and retention cleanup share one Dexie read/write transaction.
The new complete revision is inserted before saves older than the newest ten
are removed. Resume examines the suspend record and autosaves in descending
revision/time order, verifies checksums, parses the full Zod schema, and uses
the newest valid candidate. A corrupt candidate is retained for diagnosis but
is never loaded over an older valid revision.

Backup files use JSON envelope format `archipelago-ledger-backup`, version `1`.
Import validates the envelope, checksum, version tuple, nested snapshot schema,
and simulation invariants before adding a new autosave. Import never clears an
existing valid record.
