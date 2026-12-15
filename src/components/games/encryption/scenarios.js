import { shuffle } from '../roundDeck';

// Defensive applied cryptography decision cases.
// Each case has 4 distinct choices with concrete rationales for both right and wrong options.

const makeCase = ({
  id,
  difficulty,
  category,
  objectives,
  title,
  situation,
  facts,
  prompt,
  choices,
  answerIndex,
  hint,
  takeaway,
}) => ({
  id,
  difficulty,
  category,
  objectives,
  title,
  situation,
  facts,
  prompt,
  choices,
  answer: choices[answerIndex].text,
  hint,
  takeaway,
});

export const ENCRYPTION_CASES = [
  // --- EASY (8) ---
  makeCase({
    id: 'password-storage',
    difficulty: 'easy',
    category: 'Password storage',
    objectives: ['SY0-801 1.3', 'SY0-801 2.4'],
    title: 'Customer account passwords',
    situation: 'A web application stores user login credentials in a relational database. You need to protect passwords if the database is leaked.',
    facts: [
      ['Asset', 'User login database'],
      ['Requirement', 'Verify passwords at login without ever recovering plaintext'],
    ],
    prompt: 'How should the application store each password?',
    choices: [
      {
        text: 'Hash with Argon2id and a unique random salt per user',
        rationale: 'Argon2id is a slow, memory-hard password hash, and a per-user salt prevents precomputed tables and hides identical passwords.',
      },
      {
        text: 'Encrypt with AES-256-GCM using an application key',
        rationale: 'Encryption is reversible. If an attacker obtains both the database and the key, every plaintext password is exposed.',
      },
      {
        text: 'Hash with unsalted SHA-256',
        rationale: 'SHA-256 is fast on GPUs, and without a unique salt identical passwords produce identical digests.',
      },
      {
        text: 'Encode with Base64 before inserting into the table',
        rationale: 'Base64 is a public encoding with no secret key and provides zero confidentiality.',
      },
    ],
    answerIndex: 0,
    hint: 'Password verification needs a slow one-way function, not reversible encryption or encoding.',
    takeaway: 'Store passwords with a salted, memory-hard password hashing function such as Argon2id, bcrypt, or scrypt.',
  }),
  makeCase({
    id: 'iso-integrity',
    difficulty: 'easy',
    category: 'Integrity verification',
    objectives: ['SY0-801 1.3', '220-1202 2.2'],
    title: 'Operating system image check',
    situation: 'You downloaded a 4 GB server installation image from a mirror site. The vendor publishes a checksum file on its HTTPS page.',
    facts: [
      ['File', 'Server ISO from third-party mirror'],
      ['Goal', 'Detect corruption or tampering before installation'],
    ],
    prompt: 'Which verification step confirms the image matches the vendor release?',
    choices: [
      {
        text: 'Compute the file SHA-256 digest and compare it to the vendor checksum',
        rationale: 'A matching SHA-256 digest from the trusted vendor source confirms the downloaded bytes were not altered or corrupted.',
      },
      {
        text: 'Encrypt the ISO locally with AES-256 before mounting it',
        rationale: 'Encrypting a downloaded file protects confidentiality at rest but does not tell you whether the mirror modified it.',
      },
      {
        text: 'Compare the file size in bytes and the timestamp',
        rationale: 'An altered image can keep the exact same byte length and file timestamp.',
      },
      {
        text: 'Run Base64 encoding on the first megabyte',
        rationale: 'Encoding changes representation and checks neither the whole file nor its integrity.',
      },
    ],
    answerIndex: 0,
    hint: 'You need a cryptographic digest that changes completely if even one bit of the file differs.',
    takeaway: 'Verify downloaded installers against a published SHA-256 hash or vendor digital signature.',
  }),
  makeCase({
    id: 'login-in-transit',
    difficulty: 'easy',
    category: 'Data in transit',
    objectives: ['SY0-801 1.3', 'N10-009 4.2'],
    title: 'Web portal credentials in transit',
    situation: 'Employees sign in to an HR portal from coffee shops and home networks. Credentials must be protected from interception and alteration.',
    facts: [
      ['Path', 'Browser to HR web server over untrusted Wi-Fi'],
      ['Goal', 'Confidentiality, integrity, and server authentication'],
    ],
    prompt: 'Which transport protection meets all three goals?',
    choices: [
      {
        text: 'Require HTTPS with TLS 1.3 and a trusted CA certificate',
        rationale: 'TLS 1.3 authenticates the server via its certificate and encrypts and authenticates all session traffic.',
      },
      {
        text: 'Send credentials in HTTP Basic Authorization headers',
        rationale: 'HTTP Basic only Base64-encodes the username and password, leaving them readable on the wire.',
      },
      {
        text: 'Hash the password in JavaScript and send it over plain HTTP',
        rationale: 'Without TLS, an active network observer can replay the hash or tamper with the login page itself.',
      },
      {
        text: 'Use HTTP on a non-standard TCP port such as 8443',
        rationale: 'Changing the port number does not encrypt traffic or authenticate the server.',
      },
    ],
    answerIndex: 0,
    hint: 'Look for a standard transport protocol that both encrypts the channel and proves server identity.',
    takeaway: 'Use TLS (HTTPS) to protect credentials in transit rather than obfuscation or non-standard ports.',
  }),
  makeCase({
    id: 'lost-laptop-disk',
    difficulty: 'easy',
    category: 'Data at rest',
    objectives: ['SY0-801 1.3', '220-1202 2.4'],
    title: 'Field laptop data protection',
    situation: 'Sales staff carry laptops containing offline customer quotes. If a device is lost, pulling the SSD into another machine must not reveal files.',
    facts: [
      ['Asset', 'Company laptop SSD'],
      ['Threat', 'Physical theft and offline disk extraction'],
    ],
    prompt: 'Which control protects files if the drive is removed?',
    choices: [
      {
        text: 'Full-disk encryption (BitLocker or FileVault) backed by a TPM and PIN or passphrase',
        rationale: 'Full-disk encryption encrypts the entire volume with AES so the raw SSD is unreadable in another computer without the unlock factor.',
      },
      {
        text: 'A strong OS login password with NTFS permissions only',
        rationale: 'OS permissions are enforced by the running OS; booting another OS or moving the drive bypasses them.',
      },
      {
        text: 'A UEFI/BIOS setup password without disk encryption',
        rationale: 'A firmware password does not encrypt blocks on the SSD if the drive is physically removed.',
      },
      {
        text: 'Store customer quotes in a hidden folder with SHA-256 filenames',
        rationale: 'Renaming or hiding files leaves their contents in clear text on disk.',
      },
    ],
    answerIndex: 0,
    hint: 'The protection must stay on the storage media even when the drive is moved to another computer.',
    takeaway: 'Full-disk encryption protects data at rest against physical theft and offline drive extraction.',
  }),
  makeCase({
    id: 'encoding-vs-encryption',
    difficulty: 'easy',
    category: 'Encoding vs encryption',
    objectives: ['SY0-801 1.3', 'SY0-801 2.4'],
    title: 'API secret in configuration file',
    situation: 'During a code review, you find a payment API key Base64-encoded inside a JSON config file committed to source control.',
    facts: [
      ['Finding', 'Base64 string labeled encryptedApiKey'],
      ['Location', 'Shared application repository'],
    ],
    prompt: 'What is the right assessment and remediation?',
    choices: [
      {
        text: 'Base64 is reversible encoding, not encryption; rotate the key and move it to a secrets manager',
        rationale: 'Anyone can decode Base64 immediately. Because the secret entered version control, it must be rotated and stored outside the repo.',
      },
      {
        text: 'Keep the file in Git and Base64-encode it twice',
        rationale: 'Double Base64 is still trivial to decode without any key.',
      },
      {
        text: 'Replace the API key with its SHA-256 hash in the config file',
        rationale: 'Hashing is one-way, so the application could not recover the original API key needed to call the payment service.',
      },
      {
        text: 'Leave it as is because JSON files are not executed as code',
        rationale: 'Non-executable text files in source control are still readable by anyone with repository access.',
      },
    ],
    answerIndex: 0,
    hint: 'Encoding formats data for transport; it does not hide secrets.',
    takeaway: 'Never treat Base64 or hex encoding as encryption, and rotate any secret committed to source control.',
  }),
  makeCase({
    id: 'bulk-backup-encryption',
    difficulty: 'easy',
    category: 'Symmetric vs asymmetric',
    objectives: ['SY0-801 1.3', 'SY0-801 3.4'],
    title: 'Nightly 200 GB database backup',
    situation: 'A backup job archives 200 GB of patient records to off-site object storage each night and must finish within the maintenance window.',
    facts: [
      ['Volume', '200 GB per night'],
      ['Goal', 'Fast, strong confidentiality and tamper detection'],
    ],
    prompt: 'Which cryptographic approach fits bulk archive encryption?',
    choices: [
      {
        text: 'Encrypt the archive with AES-256-GCM and wrap the data key using a KMS or public key',
        rationale: 'Symmetric AES-256-GCM handles large data at high speed with integrity, while wrapping the small data key simplifies key management.',
      },
      {
        text: 'Encrypt every block of the 200 GB file directly with RSA-4096',
        rationale: 'Asymmetric algorithms like RSA are orders of magnitude slower and designed for small payloads like keys and signatures, not bulk data.',
      },
      {
        text: 'Hash the 200 GB archive with SHA-512 instead of encrypting it',
        rationale: 'Hashing produces a fixed-length digest; you cannot restore a database from a hash.',
      },
      {
        text: 'Compress the archive with gzip and password-protect the filename',
        rationale: 'Compression reduces size but provides no cryptographic confidentiality.',
      },
    ],
    answerIndex: 0,
    hint: 'Match the algorithm family to data size: symmetric for bulk data, asymmetric or KMS for key protection.',
    takeaway: 'Use symmetric authenticated encryption for bulk data and asymmetric or KMS wrapping to protect the symmetric key.',
  }),
  makeCase({
    id: 'firmware-signature',
    difficulty: 'easy',
    category: 'Digital signatures',
    objectives: ['SY0-801 1.3', 'SY0-801 4.1'],
    title: 'Network switch firmware update',
    situation: 'A vendor distributes switch firmware over public mirrors. Switches must reject any update that was modified or not built by the vendor.',
    facts: [
      ['Distribution', 'Public download mirrors'],
      ['Goal', 'Authenticity and integrity without sharing a signing secret'],
    ],
    prompt: 'Which mechanism proves the firmware came unaltered from the vendor?',
    choices: [
      {
        text: 'Verify the vendor digital signature using the vendor public key pinned on the switch',
        rationale: 'Only the vendor holds the private signing key, while every switch can verify the signature with the public key.',
      },
      {
        text: 'Embed a shared symmetric AES key inside every switch to sign updates',
        rationale: 'If a single switch is compromised and the symmetric key extracted, an attacker could forge updates for all switches.',
      },
      {
        text: 'Check an unsigned MD5 checksum hosted on the same mirror',
        rationale: 'An attacker who compromises the mirror can replace both the firmware and its unsigned checksum.',
      },
      {
        text: 'Require the filename to include the vendor name and version',
        rationale: 'Filenames are arbitrary metadata and provide no authenticity.',
      },
    ],
    answerIndex: 0,
    hint: 'Signing requires a private key kept by the vendor and verification uses a public key everyone can hold.',
    takeaway: 'Digital signatures provide authenticity and integrity when verifiers must not hold the signing secret.',
  }),
  makeCase({
    id: 'retire-md5',
    difficulty: 'easy',
    category: 'Hash selection',
    objectives: ['SY0-801 1.3', 'SY0-801 2.4'],
    title: 'Legacy document integrity check',
    situation: 'An internal audit tool still uses MD5 to verify that archived contracts have not been substituted with forged versions.',
    facts: [
      ['Current hash', 'MD5 (128-bit)'],
      ['Risk', 'Practical chosen-prefix collision attacks'],
    ],
    prompt: 'What is the right replacement for MD5 in integrity verification?',
    choices: [
      {
        text: 'Migrate to SHA-256 or SHA-3-256 (and sign digests if tampering is in scope)',
        rationale: 'SHA-256 and SHA-3-256 are collision-resistant modern hash functions suitable for integrity checks.',
      },
      {
        text: 'Switch to CRC32 because it is faster on large PDFs',
        rationale: 'CRC32 is a non-cryptographic error check and is trivial to forge deliberately.',
      },
      {
        text: 'Run MD5 twice in a row on each document',
        rationale: 'Double MD5 does not fix MD5 collision weaknesses; colliding inputs still produce identical second-round digests.',
      },
      {
        text: 'Switch to SHA-1 because it has 160 bits',
        rationale: 'SHA-1 also has practical collision attacks and is deprecated for security use.',
      },
    ],
    answerIndex: 0,
    hint: 'Avoid both MD5 and SHA-1 for collision resistance, and avoid non-cryptographic checksums.',
    takeaway: 'Replace MD5 and SHA-1 with SHA-256 or SHA-3-256 for cryptographic integrity checks.',
  }),

  // --- MEDIUM (8) ---
  makeCase({
    id: 'aead-vs-ecb',
    difficulty: 'medium',
    category: 'Cipher modes',
    objectives: ['SY0-801 1.3', 'SY0-801 2.4'],
    title: 'Encrypting structured medical records',
    situation: 'An engineer proposes AES-256-ECB to encrypt patient claim records stored in cloud buckets because it needs no initialization vector.',
    facts: [
      ['Data', 'Repeated structured fields across records'],
      ['Need', 'Hide patterns and detect ciphertext tampering'],
    ],
    prompt: 'Which mode should replace AES-256-ECB?',
    choices: [
      {
        text: 'AES-256-GCM (or ChaCha20-Poly1305) with a unique nonce per record',
        rationale: 'AEAD modes randomize identical plaintext blocks via a unique nonce and produce an authentication tag that detects tampering.',
      },
      {
        text: 'AES-128-ECB with a shorter key to reduce block repetition',
        rationale: 'Key length does not fix ECB mode; identical 16-byte plaintext blocks still encrypt to identical ciphertext blocks.',
      },
      {
        text: 'AES-256-CBC with a fixed all-zero IV and no MAC',
        rationale: 'A fixed IV leaks identical prefixes, and unauthenticated CBC is vulnerable to ciphertext modification and padding oracle attacks.',
      },
      {
        text: 'SHA-256 over the JSON record',
        rationale: 'Hashing is irreversible, so the clinic could never read the records back.',
      },
    ],
    answerIndex: 0,
    hint: 'Look for an authenticated encryption (AEAD) mode that prevents pattern leakage and detects alteration.',
    takeaway: 'Never use ECB mode; prefer authenticated encryption such as AES-GCM or ChaCha20-Poly1305 with unique nonces.',
  }),
  makeCase({
    id: 'gcm-nonce-reuse',
    difficulty: 'medium',
    category: 'Nonce management',
    objectives: ['SY0-801 1.3', 'SY0-801 2.4'],
    title: 'Static nonce in AES-GCM service',
    situation: 'A code audit finds that an API encrypts every session token using AES-256-GCM with the same key and a hardcoded 12-byte nonce.',
    facts: [
      ['Cipher', 'AES-256-GCM'],
      ['Bug', 'Hardcoded static nonce reused across tokens'],
    ],
    prompt: 'Why is this critical, and how should it be fixed?',
    choices: [
      {
        text: 'Nonce reuse in GCM breaks confidentiality and forgery protection; generate a unique nonce per encryption and rotate keys before limits',
        rationale: 'Reusing a key and nonce in GCM exposes XOR of plaintexts and allows attackers to recover the authentication key and forge tags.',
      },
      {
        text: 'Keep the static nonce secret in the KMS so callers cannot see it',
        rationale: 'Nonces do not need secrecy, they require uniqueness; hiding a reused nonce does not stop keystream reuse.',
      },
      {
        text: 'Pad every token to 256 bytes while keeping the static nonce',
        rationale: 'Padding does not prevent identical keystreams from being reused across messages.',
      },
      {
        text: 'Truncate the GCM tag to 32 bits to avoid collisions',
        rationale: 'Shortening the authentication tag weakens integrity protection and does not fix nonce reuse.',
      },
    ],
    answerIndex: 0,
    hint: 'GCM relies on counter mode internally: reusing a key and nonce reuses the exact same keystream.',
    takeaway: 'Never reuse a nonce with the same key in AES-GCM or ChaCha20-Poly1305; generate a fresh nonce per message and rotate keys.',
  }),
  makeCase({
    id: 'missing-intermediate-ca',
    difficulty: 'medium',
    category: 'PKI & certificates',
    objectives: ['SY0-801 1.3', 'N10-009 5.3'],
    title: 'Untrusted certificate on new web server',
    situation: 'A newly deployed HTTPS server has a valid, unexpired certificate from a public CA, yet Linux clients and curl fail with unable to verify the first certificate.',
    facts: [
      ['Leaf cert', 'Valid hostname, valid dates, issued by public CA'],
      ['Server config', 'Serving leaf certificate only'],
    ],
    prompt: 'What is the most likely fix on the web server?',
    choices: [
      {
        text: 'Configure the server to send the full certificate chain including the intermediate CA certificate',
        rationale: 'Clients trust the Root CA, not every intermediate. Sending the intermediate lets clients build the trust chain to the root.',
      },
      {
        text: 'Install the server private key on every client machine',
        rationale: 'Private keys must never be distributed to clients; doing so compromises the server identity.',
      },
      {
        text: 'Disable certificate verification in client libraries',
        rationale: 'Skipping verification opens clients to man-in-the-middle interception.',
      },
      {
        text: 'Replace the certificate with a self-signed certificate',
        rationale: 'A self-signed certificate is not chained to a trusted public root and will fail verification for all clients.',
      },
    ],
    answerIndex: 0,
    hint: 'Clients have the Root CA in their trust store, but they need the link between the leaf and the root.',
    takeaway: 'Servers must serve the leaf certificate together with any required intermediate CA certificates.',
  }),
  makeCase({
    id: 'leaked-private-key',
    difficulty: 'medium',
    category: 'Key lifecycle',
    objectives: ['SY0-801 1.3', 'SY0-801 4.7'],
    title: 'TLS private key committed to repository',
    situation: 'A developer accidentally pushed prod.key (the TLS private key for billing.example.com) to a public repository for ten minutes before deleting the commit.',
    facts: [
      ['Exposure', 'Private key public for 10 minutes'],
      ['Certificate', 'Valid for another 11 months'],
    ],
    prompt: 'What action must the security team take immediately?',
    choices: [
      {
        text: 'Revoke the certificate, generate a brand-new key pair, and deploy a newly issued certificate',
        rationale: 'Once exposed, assume the private key is copied. Revoking the old certificate and issuing one for a new key pair removes trust in the leaked key.',
      },
      {
        text: 'Force-push to remove the commit and keep using the existing certificate',
        rationale: 'Automated scanners scrape public commits within seconds; deleting history does not un-expose a leaked key.',
      },
      {
        text: 'Ask the CA to re-sign the same CSR with a new serial number',
        rationale: 'Re-signing the same CSR reuses the compromised key pair.',
      },
      {
        text: 'Wait until the certificate expires naturally to avoid a brief deployment',
        rationale: 'Leaving a compromised private key trusted for 11 months enables impersonation.',
      },
    ],
    answerIndex: 0,
    hint: 'A private key that was public even briefly must be treated as permanently compromised.',
    takeaway: 'On private key exposure, revoke the certificate, generate a fresh key pair, and deploy a replacement.',
  }),
  makeCase({
    id: 'sign-and-encrypt-contract',
    difficulty: 'medium',
    category: 'Asymmetric cryptography',
    objectives: ['SY0-801 1.3', 'SY0-801 1.1'],
    title: 'Confidential signed partner contract',
    situation: 'Legal must email an acquisition term sheet to an external partner. Only the partner may read it, and the partner must be able to prove it came unaltered from Legal.',
    facts: [
      ['Confidentiality', 'Readable only by the partner'],
      ['Authenticity', 'Provably signed by Legal'],
    ],
    prompt: 'Which public-key combination provides both properties?',
    choices: [
      {
        text: 'Sign the document with Legal private key, and encrypt the session key with the partner public key',
        rationale: 'Signing with Legal private key proves origin and integrity; encrypting for the partner public key restricts decryption to the partner private key.',
      },
      {
        text: 'Encrypt the document with Legal private key only',
        rationale: 'Anyone with Legal public key could reverse that operation, so it provides no confidentiality.',
      },
      {
        text: 'Encrypt the document with Legal public key and email the SHA-256 hash',
        rationale: 'Encrypting with Legal public key means only Legal could decrypt it, not the partner.',
      },
      {
        text: 'Zip the document with a password and include the password in the same email',
        rationale: 'Sending the decryption secret in the same channel defeats confidentiality and provides no non-repudiation.',
      },
    ],
    answerIndex: 0,
    hint: 'Separate the two jobs: whose private key proves authorship, and whose public key locks content for reading?',
    takeaway: 'Sign with the sender private key for authenticity and encrypt with the recipient public key for confidentiality.',
  }),
  makeCase({
    id: 'perfect-forward-secrecy',
    difficulty: 'medium',
    category: 'Key exchange',
    objectives: ['SY0-801 1.3', 'N10-009 4.2'],
    title: 'Protecting past TLS captures',
    situation: 'A financial portal wants assurance that if its server TLS private key is ever stolen in the future, previously recorded network captures cannot be decrypted.',
    facts: [
      ['Threat', 'Passive recording today, key compromise later'],
      ['Goal', 'Past sessions remain unreadable'],
    ],
    prompt: 'Which TLS configuration enforces this property?',
    choices: [
      {
        text: 'Require ephemeral key exchange (ECDHE) as enforced by TLS 1.3',
        rationale: 'Ephemeral Diffie-Hellman generates unique per-session keys that are discarded after the session, providing Perfect Forward Secrecy.',
      },
      {
        text: 'Use static RSA key exchange with a 4096-bit server key',
        rationale: 'With static RSA key exchange, anyone who later obtains the server private key can decrypt all recorded handshakes and traffic.',
      },
      {
        text: 'Switch the symmetric cipher from AES-128 to AES-256 while keeping static RSA key exchange',
        rationale: 'A wider symmetric key does not help if the session key itself can be recovered from the recorded RSA key exchange.',
      },
      {
        text: 'Enable HTTP Strict Transport Security (HSTS) only',
        rationale: 'HSTS prevents protocol downgrade to HTTP, but does not provide forward secrecy if static key exchange is used.',
      },
    ],
    answerIndex: 0,
    hint: 'Session keys must be negotiated with temporary keys that are never stored long-term.',
    takeaway: 'Use ephemeral key exchange (ECDHE / TLS 1.3) to guarantee Perfect Forward Secrecy.',
  }),
  makeCase({
    id: 'webhook-hmac',
    difficulty: 'medium',
    category: 'Message authentication',
    objectives: ['SY0-801 1.3', 'SY0-801 4.1'],
    title: 'Authenticating payment webhooks',
    situation: 'A payment provider posts JSON event webhooks to your HTTPS endpoint. You share a secret signing key and must verify each request really came from the provider and was not modified.',
    facts: [
      ['Channel', 'Server-to-server webhook with shared secret'],
      ['Goal', 'Verify origin and payload integrity'],
    ],
    prompt: 'Which integrity check should the webhook receiver require?',
    choices: [
      {
        text: 'Verify an HMAC-SHA256 signature header over the raw payload and timestamp',
        rationale: 'HMAC-SHA256 binds the shared secret and payload safely against length-extension attacks, and including a timestamp resists replay.',
      },
      {
        text: 'Check a plain SHA-256 hash of the JSON body without a secret',
        rationale: 'Anyone can compute SHA-256 over a forged payload, so an unkeyed hash does not prove sender authenticity.',
      },
      {
        text: 'Compute SHA-256(secret || body) directly',
        rationale: 'Naive secret-prefix hashing with Merkle-Damgard hashes like SHA-256 is vulnerable to length-extension attacks; use HMAC instead.',
      },
      {
        text: 'Verify the HTTP User-Agent header matches the payment provider',
        rationale: 'Request headers like User-Agent are trivial for any sender to spoof.',
      },
    ],
    answerIndex: 0,
    hint: 'When two parties share a secret key, use a keyed message authentication code rather than a plain hash.',
    takeaway: 'Use HMAC-SHA256 (with replay protection) to authenticate messages using a shared secret.',
  }),
  makeCase({
    id: 'key-storage-separation',
    difficulty: 'medium',
    category: 'Key management',
    objectives: ['SY0-801 1.3', 'SY0-801 3.2'],
    title: 'Database encryption key placement',
    situation: 'An app encrypts tax IDs with AES-256-GCM before writing them to PostgreSQL, but stores the AES key in a settings table inside the same PostgreSQL database.',
    facts: [
      ['Finding', 'Ciphertext and key live in the same database'],
      ['Threat', 'SQL injection or stolen database backup'],
    ],
    prompt: 'How should the architecture separate the key from the data?',
    choices: [
      {
        text: 'Keep the master key in a dedicated KMS or HSM and restrict access via IAM and audit logging',
        rationale: 'Separating key storage from the database ensures a stolen SQL dump or backup cannot be decrypted without separate KMS authorization.',
      },
      {
        text: 'Base64-encode the key and move it to a different schema in the same database',
        rationale: 'A different schema in the same database is still included in the same backup and accessible to the same DB credentials.',
      },
      {
        text: 'Embed the AES key inside the React frontend bundle',
        rationale: 'Frontend code is delivered to every browser and exposes the key publicly.',
      },
      {
        text: 'Store the SHA-256 hash of the AES key in the settings table',
        rationale: 'A hash cannot be used to recover the AES key needed for decryption.',
      },
    ],
    answerIndex: 0,
    hint: 'If the key travels inside the same backup as the ciphertext, encryption adds almost no protection.',
    takeaway: 'Separate encryption keys from encrypted data by managing master keys in a KMS or HSM.',
  }),

  // --- HARD (8) ---
  makeCase({
    id: 'envelope-key-rotation',
    difficulty: 'hard',
    category: 'Key management',
    objectives: ['SY0-801 1.3', 'SY0-801 3.1'],
    title: 'Rotating keys across 50 TB of archives',
    situation: 'Compliance requires annual master key rotation across 50 TB of encrypted customer files, but re-encrypting all 50 TB in one maintenance window is infeasible.',
    facts: [
      ['Scale', '50 TB of object storage'],
      ['Requirement', 'Fast, auditable key rotation'],
    ],
    prompt: 'Which encryption architecture supports fast key rotation at scale?',
    choices: [
      {
        text: 'Envelope encryption: encrypt each object with a unique DEK wrapped by a KMS KEK, and re-wrap DEKs on rotation',
        rationale: 'Rotating the KEK only requires re-wrapping tiny encrypted DEKs rather than re-encrypting 50 TB of bulk data, and isolates blast radius per object.',
      },
      {
        text: 'Encrypt all 50 TB with a single static AES key shared across all microservices',
        rationale: 'A single key forces full re-encryption on rotation and increases nonce-collision and compromise blast radius.',
      },
      {
        text: 'Encrypt every file directly with an RSA-4096 key stored in the KMS',
        rationale: 'RSA cannot practically encrypt multi-gigabyte objects and KMS APIs have small payload limits.',
      },
      {
        text: 'Disable encryption during the rotation window and re-upload plaintext',
        rationale: 'Staging plaintext removes confidentiality and violates compliance controls.',
      },
    ],
    answerIndex: 0,
    hint: 'Use a two-tier key hierarchy so rotating the top-level key only touches small wrapped keys.',
    takeaway: 'Envelope encryption (DEK per object, wrapped by a KMS KEK) enables scalable rotation and limits key reuse.',
  }),
  makeCase({
    id: 'mtls-service-mesh',
    difficulty: 'hard',
    category: 'Transport & PKI',
    objectives: ['SY0-801 1.3', 'SY0-801 3.2', 'N10-009 4.2'],
    title: 'Zero-trust microservice authentication',
    situation: 'An internal ledger API must cryptographically verify both the server identity and each calling microservice identity without passing long-lived static API keys.',
    facts: [
      ['Environment', 'Internal microservice cluster'],
      ['Requirement', 'Two-way cryptographic authentication at transport layer'],
    ],
    prompt: 'Which control satisfies this requirement?',
    choices: [
      {
        text: 'Mutual TLS (mTLS) using short-lived certificates issued by an internal CA',
        rationale: 'mTLS authenticates both client and server certificates during the TLS handshake, eliminating static bearer secrets.',
      },
      {
        text: 'Standard one-way TLS combined with a static X-Service-Name header',
        rationale: 'One-way TLS only authenticates the server; any caller can forge an unauthenticated HTTP header.',
      },
      {
        text: 'Plain HTTP inside the cluster restricted by a /16 IP allowlist',
        rationale: 'Unencrypted internal traffic leaves payloads exposed to lateral movement and does not authenticate individual services.',
      },
      {
        text: 'Shared static API key passed in URL query parameters over TLS',
        rationale: 'Query parameters leak into access logs and proxies, and a static shared key does not identify individual callers.',
      },
    ],
    answerIndex: 0,
    hint: 'Standard HTTPS verifies only the server; you need certificate verification in both directions.',
    takeaway: 'Use mutual TLS (mTLS) with short-lived certificates to authenticate both ends of service-to-service traffic.',
  }),
  makeCase({
    id: 'offline-root-ca',
    difficulty: 'hard',
    category: 'PKI architecture',
    objectives: ['SY0-801 1.3', 'SY0-801 3.1'],
    title: 'Designing an enterprise Root CA',
    situation: 'Your organization is standing up an internal PKI to issue thousands of workstation and server certificates. A compromised Root CA would invalidate trust across the entire enterprise.',
    facts: [
      ['Scale', 'Thousands of daily automated issuances'],
      ['Risk', 'Root CA compromise requires re-trusting every endpoint'],
    ],
    prompt: 'Which PKI hierarchy and key protection design minimizes root exposure?',
    choices: [
      {
        text: 'Keep the Root CA offline in a FIPS-validated HSM and use online issuing intermediate CAs for daily certs',
        rationale: 'An offline HSM-backed Root CA minimizes attack surface, while online intermediate CAs can be revoked and replaced without touching endpoint root stores.',
      },
      {
        text: 'Run the Root CA directly on an internet-facing ACME server for convenience',
        rationale: 'Exposing the Root CA online puts the entire enterprise trust anchor at direct risk.',
      },
      {
        text: 'Store the Root CA private key in an encrypted zip file on the IT file share',
        rationale: 'A shared file is exportable and lacks hardware tamper resistance and split-custody controls.',
      },
      {
        text: 'Issue one 10-year wildcard certificate instead of running a PKI',
        rationale: 'Sharing one private key across all servers means any single host compromise exposes every service.',
      },
    ],
    answerIndex: 0,
    hint: 'Separate the long-lived trust anchor from the day-to-day certificate issuance workload.',
    takeaway: 'Keep Root CAs offline in HSMs and delegate routine certificate issuance to intermediate CAs.',
  }),
  makeCase({
    id: 'ocsp-stapling',
    difficulty: 'hard',
    category: 'Certificate revocation',
    objectives: ['SY0-801 1.3', 'N10-009 4.2'],
    title: 'Revocation check latency and privacy',
    situation: 'High-traffic web clients experience handshake delays when querying the CA OCSP responder directly, and privacy reviewers note that OCSP queries reveal which sites users visit.',
    facts: [
      ['Issue', 'Client-to-CA OCSP lookups add latency and leak browsing history'],
      ['Goal', 'Keep revocation checks active without direct client-to-CA calls'],
    ],
    prompt: 'Which server-side improvement solves both problems?',
    choices: [
      {
        text: 'Enable OCSP stapling on the web server (or pair with short-lived automated certificates)',
        rationale: 'With OCSP stapling, the server fetches and caches the CA-signed OCSP response and attaches it to the TLS handshake, protecting privacy and cutting latency.',
      },
      {
        text: 'Instruct clients to ignore all certificate revocation checks',
        rationale: 'Disabling revocation checks allows revoked, compromised certificates to remain accepted.',
      },
      {
        text: 'Extend certificate validity to five years so checks happen less often',
        rationale: 'Longer validity increases exposure if a key is compromised and violates modern browser limits.',
      },
      {
        text: 'Embed the full CA CRL inside every HTML response',
        rationale: 'TLS validates certificates during the handshake before HTML is sent, and CRLs can be huge.',
      },
    ],
    answerIndex: 0,
    hint: 'The server can fetch the CA-signed revocation status once and deliver it during the TLS handshake.',
    takeaway: 'OCSP stapling delivers CA-signed revocation status in the TLS handshake without leaking client browsing to the CA.',
  }),
  makeCase({
    id: 'passphrase-kdf-backup',
    difficulty: 'hard',
    category: 'Key derivation',
    objectives: ['SY0-801 1.3', 'SY0-801 2.4'],
    title: 'Passphrase-encrypted offline backup',
    situation: 'An administrator writes a CLI tool that encrypts local recovery files with AES-256-GCM using a key derived from a human-entered passphrase.',
    facts: [
      ['Input', 'Human-chosen passphrase'],
      ['Output', '256-bit AES-GCM key'],
    ],
    prompt: 'How should the tool turn the passphrase into the AES-256 key?',
    choices: [
      {
        text: 'Derive the key with Argon2id (or scrypt/PBKDF2 with high iterations) and a unique random salt stored with the file',
        rationale: 'A memory-hard KDF with a unique salt slows offline brute-force attempts dramatically if the encrypted file is stolen.',
      },
      {
        text: 'Use SHA-256(passphrase) directly as the 32-byte AES key',
        rationale: 'A single unsalted SHA-256 hash is extremely fast to brute-force offline on GPUs.',
      },
      {
        text: 'Pad the passphrase with zeros to 32 bytes and pass it directly to AES',
        rationale: 'Zero-padding low-entropy ASCII passphrases leaves most key bytes predictable and provides no work factor.',
      },
      {
        text: 'Use HKDF-SHA256 directly on the raw passphrase without stretching',
        rationale: 'HKDF is designed for high-entropy key material, not low-entropy human passphrases.',
      },
    ],
    answerIndex: 0,
    hint: 'Human passphrases have low entropy, so key derivation must add salt and high computational cost.',
    takeaway: 'Use a salted, memory-hard KDF like Argon2id or scrypt when deriving encryption keys from passphrases.',
  }),
  makeCase({
    id: 'constant-time-mac',
    difficulty: 'hard',
    category: 'Implementation safety',
    objectives: ['SY0-801 1.3', 'SY0-801 2.4'],
    title: 'Timing leak in HMAC verification',
    situation: 'A security review flags `if (computedMac === requestMac)` inside a high-volume API gateway that verifies HMAC-SHA256 request signatures.',
    facts: [
      ['Code', 'Standard string equality (===) on hex MAC digests'],
      ['Risk', 'Early-exit comparison leaks matching prefix length over many requests'],
    ],
    prompt: 'What is the defensive fix?',
    choices: [
      {
        text: 'Compare the raw MAC byte buffers using a constant-time comparison function such as timingSafeEqual',
        rationale: 'Constant-time comparison inspects every byte regardless of where a mismatch occurs, eliminating timing side channels.',
      },
      {
        text: 'Switch from HMAC-SHA256 to HMAC-MD5 so verification finishes faster',
        rationale: 'Changing the hash does not eliminate early-exit string comparison timing differences and weakens the digest.',
      },
      {
        text: 'Compare only the first 4 bytes of the HMAC',
        rationale: 'Truncating to 32 bits makes brute-force forgery trivial.',
      },
      {
        text: 'Base64-encode both strings before using ===',
        rationale: 'Base64 strings still exit early on the first differing character.',
      },
    ],
    answerIndex: 0,
    hint: 'Standard string equality stops at the first mismatched byte; MAC checks must take the same time on every failure.',
    takeaway: 'Always verify HMACs and secret tokens with constant-time comparison to prevent timing side channels.',
  }),
  makeCase({
    id: 'pinning-vs-rotation',
    difficulty: 'hard',
    category: 'Certificate lifecycle',
    objectives: ['SY0-801 1.3', 'SY0-801 1.2'],
    title: 'Mobile app certificate pinning outage risk',
    situation: 'A banking mobile app hardcoded a pin to its API leaf certificate. Automated renewal is due in 14 days, and older app versions will stop connecting if the leaf key changes.',
    facts: [
      ['Risk', 'Hardcoded single leaf pin breaks app on routine renewal'],
      ['Goal', 'Preserve TLS security while supporting safe certificate rotation'],
    ],
    prompt: 'What is the safest long-term certificate strategy?',
    choices: [
      {
        text: 'Rely on standard WebPKI with Certificate Transparency monitoring, or pin a backup SPKI/CA key with a tested rotation plan',
        rationale: 'Modern WebPKI plus CT monitoring avoids brittle lockouts; if pinning is required, backup pins and rotation paths prevent outages.',
      },
      {
        text: 'Issue a 10-year leaf certificate so the pin rarely needs updating',
        rationale: 'Public CAs cap leaf lifetimes far shorter than 10 years, and long-lived keys raise compromise impact.',
      },
      {
        text: 'Disable TLS certificate validation during the renewal week',
        rationale: 'Disabling TLS validation exposes all mobile banking traffic to interception.',
      },
      {
        text: 'Ship the server private key inside the mobile app so it can re-sign certs',
        rationale: 'Embedding a server private key in client apps gives the key to every user and attacker.',
      },
    ],
    answerIndex: 0,
    hint: 'Single leaf pins are fragile during routine or emergency key rotation.',
    takeaway: 'Prefer standard WebPKI with Certificate Transparency monitoring, or always maintain backup pins and a rotation plan.',
  }),
  makeCase({
    id: 'crypto-agility-pqc',
    difficulty: 'hard',
    category: 'Cryptographic agility',
    objectives: ['SY0-801 1.3', 'SY0-801 3.1'],
    title: 'Long-term archive confidentiality',
    situation: 'A genomic research archive must keep records confidential for 25+ years. Security leadership is concerned about adversaries recording encrypted transfers today to decrypt later.',
    facts: [
      ['Retention', '25+ year confidentiality requirement'],
      ['Threat', 'Harvest now, decrypt later against classical public-key exchange'],
    ],
    prompt: 'Which architectural approach addresses this long-term risk?',
    choices: [
      {
        text: 'Build cryptographic agility using hybrid post-quantum key exchange (such as X25519 + ML-KEM) in transit and AES-256 at rest',
        rationale: 'Hybrid PQC key exchange protects recorded handshakes against future quantum decryption while keeping classical security, and AES-256 retains a strong security margin.',
      },
      {
        text: 'Replace AES-256 at rest with RSA-2048',
        rationale: 'RSA-2048 is slower, unsuitable for bulk data, and vulnerable to future quantum factoring attacks.',
      },
      {
        text: 'Switch from AES-256 to 3DES because it applies three rounds of encryption',
        rationale: '3DES is deprecated, slow, and has a small 64-bit block size vulnerable to birthday attacks.',
      },
      {
        text: 'Lock the protocol to TLS 1.2 without forward secrecy for stability',
        rationale: 'Removing forward secrecy makes recorded traffic even easier to decrypt later.',
      },
    ],
    answerIndex: 0,
    hint: 'Combine classical and post-quantum key agreement for transit, and keep strong 256-bit symmetric encryption at rest.',
    takeaway: 'Plan for cryptographic agility with hybrid post-quantum key exchange for long-lived secrets and AES-256 at rest.',
  }),
];

const LEVELS = {
  easy: ['easy'],
  medium: ['easy', 'medium'],
  hard: ['medium', 'hard'],
};

export function getEncryptionPool(difficulty) {
  const allowed = LEVELS[difficulty] || LEVELS.easy;
  return ENCRYPTION_CASES.filter(item => allowed.includes(item.difficulty));
}

export function prepareEncryptionCase(item, random = Math.random) {
  const choices = shuffle(item.choices, random);
  return {
    ...item,
    choices,
    optionTexts: choices.map(choice => choice.text),
    rationalesByText: Object.fromEntries(choices.map(choice => [choice.text, choice.rationale])),
  };
}
