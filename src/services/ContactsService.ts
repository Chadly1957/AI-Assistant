import * as Contacts from 'expo-contacts';

export interface ResolvedContact {
  name: string;
  phoneNumber: string;
}

/** Request contacts permission. Returns true if granted. */
export async function requestContactsPermission(): Promise<boolean> {
  const { status } = await Contacts.requestPermissionsAsync();
  return status === 'granted';
}

/** Check current contacts permission without prompting. */
export async function hasContactsPermission(): Promise<boolean> {
  const { status } = await Contacts.getPermissionsAsync();
  return status === 'granted';
}

/**
 * Find the best phone number for a contact name.
 * Returns the first match or null if not found / no permission.
 */
export async function findContactByName(name: string): Promise<ResolvedContact | null> {
  const granted = await hasContactsPermission();
  if (!granted) {
    const nowGranted = await requestContactsPermission();
    if (!nowGranted) return null;
  }

  const { data } = await Contacts.getContactsAsync({
    fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Name],
    name,
  });

  for (const contact of data) {
    const raw = contact.phoneNumbers?.[0]?.number;
    if (!raw) continue;
    return {
      name: contact.name ?? name,
      phoneNumber: normalisePhone(raw),
    };
  }

  return null;
}

/**
 * Search contacts and return up to 5 matching names/numbers.
 * Useful when Claude needs to disambiguate (e.g. multiple "Johns").
 */
export async function searchContacts(query: string): Promise<ResolvedContact[]> {
  const granted = await hasContactsPermission();
  if (!granted) return [];

  const { data } = await Contacts.getContactsAsync({
    fields: [Contacts.Fields.PhoneNumbers, Contacts.Fields.Name],
    name: query,
  });

  return data
    .filter((c) => (c.phoneNumbers?.length ?? 0) > 0)
    .slice(0, 5)
    .map((c) => ({
      name: c.name ?? query,
      phoneNumber: normalisePhone(c.phoneNumbers![0].number ?? ''),
    }));
}

/** Strip spaces and dashes but keep + and digits. */
function normalisePhone(raw: string): string {
  return raw.replace(/[\s\-().]/g, '');
}
