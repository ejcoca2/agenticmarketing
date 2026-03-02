"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { trpc } from "@/lib/trpc/client"

interface UseCampaignMutationsOptions {
  campaignId?: string
  clientId?: string
  /** Called after a successful create (e.g. to navigate) */
  onCreated?: (campaign: { id: string; clientId: string }) => void
}

export function useCampaignMutations({
  campaignId,
  clientId,
  onCreated,
}: UseCampaignMutationsOptions = {}) {
  const router = useRouter()
  const utils = trpc.useUtils()
  const [saveError, setSaveError] = useState<string | null>(null)

  const invalidateAll = (cId?: string) => {
    utils.campaigns.getAll.invalidate()
    if (campaignId) utils.campaigns.getById.invalidate({ id: campaignId })
    const resolvedClientId = cId ?? clientId
    if (resolvedClientId) utils.clients.getCampaigns.invalidate({ clientId: resolvedClientId })
  }

  const createMutation = trpc.campaigns.create.useMutation({
    onSuccess: (campaign) => {
      setSaveError(null)
      invalidateAll(campaign.clientId)
      onCreated?.(campaign) ?? router.push(`/campaigns/${campaign.id}`)
    },
    onError: (err) => setSaveError(err.message),
  })

  const updateMutation = trpc.campaigns.update.useMutation({
    onSuccess: () => {
      setSaveError(null)
      invalidateAll()
      router.refresh()
    },
    onError: (err) => setSaveError(err.message),
  })

  return {
    createMutation,
    updateMutation,
    saveError,
    setSaveError,
    isSaving: createMutation.isPending || updateMutation.isPending,
  }
}
