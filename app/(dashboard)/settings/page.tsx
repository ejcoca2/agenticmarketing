import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6 p-6 lg:p-8">
      <PageHeader
        title="Settings"
        description="Manage your workspace and preferences"
      />

      <div className="mx-auto w-full max-w-2xl">
        <div className="rounded-xl border border-border bg-card">
          {/* Workspace */}
          <div className="p-6">
            <h3 className="text-sm font-semibold text-card-foreground">Workspace</h3>
            <p className="text-xs text-muted-foreground mt-0.5 mb-4">General workspace settings</p>
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label className="text-sm">Workspace Name</Label>
                <Input defaultValue="My Agency" className="bg-background" />
              </div>
              <div className="flex flex-col gap-2">
                <Label className="text-sm">Default Currency</Label>
                <Input defaultValue="USD" className="bg-background" />
              </div>
            </div>
          </div>

          <Separator />

          {/* AI Preferences */}
          <div className="p-6">
            <h3 className="text-sm font-semibold text-card-foreground">AI Preferences</h3>
            <p className="text-xs text-muted-foreground mt-0.5 mb-4">Configure how AI generates content</p>
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-card-foreground">Auto-generate variations</p>
                  <p className="text-xs text-muted-foreground">Automatically create A/B test variations</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-card-foreground">Include platform-specific formatting</p>
                  <p className="text-xs text-muted-foreground">Optimize copy for each platform's requirements</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-card-foreground">Brand voice consistency check</p>
                  <p className="text-xs text-muted-foreground">Ensure all content matches brand guidelines</p>
                </div>
                <Switch />
              </div>
            </div>
          </div>

          <Separator />

          {/* Notifications */}
          <div className="p-6">
            <h3 className="text-sm font-semibold text-card-foreground">Notifications</h3>
            <p className="text-xs text-muted-foreground mt-0.5 mb-4">Choose what you want to be notified about</p>
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-card-foreground">Campaign completions</p>
                  <p className="text-xs text-muted-foreground">Get notified when AI finishes generating</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-card-foreground">Client activity</p>
                  <p className="text-xs text-muted-foreground">Updates when clients review content</p>
                </div>
                <Switch defaultChecked />
              </div>
            </div>
          </div>

          <Separator />

          <div className="flex justify-end gap-2 p-6">
            <Button variant="outline">Cancel</Button>
            <Button>Save Changes</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
