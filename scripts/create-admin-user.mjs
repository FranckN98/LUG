#!/usr/bin/env node
/**
 * Creates an admin account, or resets its password.
 *
 * Usage (from the project folder):
 *   node scripts/create-admin-user.mjs --email ryan@example.com --name "Ryan Curtis Dombeu" --role owner
 *   node scripts/create-admin-user.mjs --email ryan@example.com --reset-password
 *   node scripts/create-admin-user.mjs --email ryan@example.com --reset-2fa   (lost phone)
 *
 * The password is typed at a hidden prompt (or read from ADMIN_NEW_PASSWORD
 * for automation) and stored only as a scrypt hash. It is never printed.
 * Uses DATABASE_URL from .env: check which database it points to first.
 *
 * Roles: owner | admin | events | partnerships | editor
 */
import { randomBytes, scrypt as scryptCallback } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const ROLES = ['owner', 'admin', 'events', 'partnerships', 'editor'];
const MIN_PASSWORD_LENGTH = 12;

// Same format and parameters as src/lib/password.ts (checked by src/lib/password.test.ts).
const N = 2 ** 15;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const MAX_MEMORY = 64 * 1024 * 1024;

export function hashPassword(password) {
  const salt = randomBytes(16);
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, KEY_LENGTH, { N, r: R, p: P, maxmem: MAX_MEMORY }, (err, key) =>
      err ? reject(err) : resolve(['scrypt', N, R, P, salt.toString('base64url'), key.toString('base64url')].join('$')),
    );
  });
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) continue;
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) args[key] = true;
    else args[key] = argv[++i];
  }
  return args;
}

/** Reads a line from the terminal without echoing it. */
function promptHidden(question) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) {
      reject(new Error('No terminal to type the password in. Set ADMIN_NEW_PASSWORD instead.'));
      return;
    }
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === '\r' || char === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          stdout.write('\n');
          resolve(value);
          return;
        }
        if (char === '\u0003') {
          stdout.write('\n');
          process.exit(130);
        }
        if (char === '\u007f' || char === '\b') value = value.slice(0, -1);
        else value += char;
      }
    };
    stdin.on('data', onData);
  });
}

async function readPassword() {
  if (process.env.ADMIN_NEW_PASSWORD) return process.env.ADMIN_NEW_PASSWORD;
  const first = await promptHidden('Mot de passe (12 caractères minimum) : ');
  const second = await promptHidden('Confirmer le mot de passe : ');
  if (first !== second) throw new Error('Les deux mots de passe ne correspondent pas.');
  return first;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const email = typeof args.email === 'string' ? args.email.toLowerCase().trim() : '';
  if (!email || !email.includes('@')) {
    throw new Error('Usage: node scripts/create-admin-user.mjs --email <email> --name "<name>" --role <role>\n' +
      '   or: node scripts/create-admin-user.mjs --email <email> --reset-password');
  }

  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  try {
    const existing = await prisma.adminUser.findUnique({ where: { email } });

    if (args['reset-2fa']) {
      if (!existing) throw new Error(`Aucun compte admin pour ${email}.`);
      await prisma.adminUser.update({
        where: { id: existing.id },
        data: { totpSecret: null, totpEnabledAt: null, totpLastStep: null, sessionVersion: { increment: 1 } },
      });
      await prisma.adminAuditLog.create({ data: { userId: existing.id, action: 'two_factor_reset', resource: 'users', resourceId: existing.id, details: 'via CLI script' } });
      console.log(`Double authentification réinitialisée pour ${email}. Un nouveau QR code sera proposé à la prochaine connexion.`);
      return;
    }

    if (args['reset-password']) {
      if (!existing) throw new Error(`Aucun compte admin pour ${email}.`);
      const password = await readPassword();
      if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`);
      await prisma.adminUser.update({
        where: { id: existing.id },
        // Signs the user out of every session.
        data: { passwordHash: await hashPassword(password), sessionVersion: { increment: 1 } },
      });
      await prisma.adminAuditLog.create({ data: { userId: existing.id, action: 'password_reset', resource: 'users', resourceId: existing.id, details: 'via CLI script' } });
      console.log(`Mot de passe changé pour ${email}. Ses sessions ouvertes sont fermées.`);
      return;
    }

    if (existing) throw new Error(`Un compte existe déjà pour ${email}. Utilisez --reset-password pour changer son mot de passe.`);
    const name = typeof args.name === 'string' ? args.name.trim() : '';
    if (!name) throw new Error('--name est obligatoire.');
    const role = typeof args.role === 'string' ? args.role : '';
    if (!ROLES.includes(role)) throw new Error(`--role doit être l'un de : ${ROLES.join(', ')}.`);

    const password = await readPassword();
    if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`Le mot de passe doit faire au moins ${MIN_PASSWORD_LENGTH} caractères.`);

    const user = await prisma.adminUser.create({
      data: { email, name, role, passwordHash: await hashPassword(password) },
    });
    await prisma.adminAuditLog.create({ data: { userId: user.id, action: 'create_user', resource: 'users', resourceId: user.id, details: `role=${role}, via CLI script` } });
    console.log(`Compte créé : ${name} <${email}>, rôle ${role}.`);
  } finally {
    await prisma.$disconnect();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
