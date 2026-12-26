import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./db";
import { supabase } from "./supabase/server";

export const currentUser = cache(async () => {
  const { data } = await (await supabase()).auth.getClaims();
  const c = data?.claims;
  if (!c?.sub || !c.email) return null;
  return { id: c.sub, email: String(c.email).toLowerCase() };
});

// The signed-in user's household membership. Invitations made by email are claimed on first visit.
export const currentMember = cache(async () => {
  const user = await currentUser();
  if (!user) redirect("/login");
  await db.member.updateMany({ where: { email: user.email, userId: null }, data: { userId: user.id } });
  const member = await db.member.findFirst({ where: { userId: user.id }, include: { household: true }, orderBy: { role: "asc" } });
  return { user, member };
});

// Every page and action that touches household data goes through this: it is the access check.
export async function requireHousehold() {
  const { user, member } = await currentMember();
  if (!member) redirect("/welcome");
  return { user, member, householdId: member.householdId };
}
