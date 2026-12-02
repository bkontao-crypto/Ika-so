export function getAgencyApplicationState(applications = []) {
  // listMine renvoie les demandes par date décroissante : la dernière demande AGENCE fait foi.
  const latest = applications.find((a) => a.type === "AGENCE");
  if (!latest) return { pending: undefined, verified: undefined, rejected: undefined, latest: undefined };
  const pending = ["PENDING", "UNDER_REVIEW", "ADDITIONAL_INFO_REQUIRED"].includes(latest.status)
    || (latest.status === "APPROVED" && latest.agency_proof_status !== "ACCEPTED")
    ? latest : undefined;
  const verified = latest.status === "APPROVED" && latest.agency_proof_status === "ACCEPTED" ? latest : undefined;
  const rejected = latest.status === "REJECTED" ? latest : undefined;
  return { pending, verified, rejected, latest };
}
