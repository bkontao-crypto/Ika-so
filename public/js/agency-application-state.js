export function getAgencyApplicationState(applications = []) {
  const pending = applications.find((a) => ["PENDING", "UNDER_REVIEW", "ADDITIONAL_INFO_REQUIRED"].includes(a.status))
    ?? applications.find((a) => a.type === "AGENCE" && a.status === "APPROVED" && a.agency_proof_status !== "ACCEPTED");
  const verified = applications.find((a) => a.type === "AGENCE" && a.status === "APPROVED" && a.agency_proof_status === "ACCEPTED");
  return { pending, verified };
}
