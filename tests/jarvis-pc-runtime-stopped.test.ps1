Set-StrictMode -Version Latest
$ErrorActionPreference='Stop'
$tokens=$null; $errors=$null
$source=Join-Path $PSScriptRoot '..\scripts\goriq-pc-runtime-refresh-windows.ps1'
$ast=[Management.Automation.Language.Parser]::ParseFile($source,[ref]$tokens,[ref]$errors)
if($errors.Count){throw 'runtime-script-parse'}
foreach($name in @('Get-ExistingAdbIdentity','Wait-Health','Get-LiveListeners','Assert-StoppedInstallation','Assert-State-Preserved','Same-Bytes','Assert-StoppedRollback')){
  $definition=$ast.Find({param($n) $n -is [Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -eq $name},$true)
  if($null -ne $definition){Invoke-Expression $definition.Extent.Text}
}
$ports=@(3000,8787,8790,8792); $taskName='JARVIS Remote Host'
$releaseRoot='C:\fixture\JARVIS\releases\candidate'; $installationRoot='C:\fixture\JARVIS'
$taskXml='fixture-task-xml'; $fixtureTaskState='Running'; $fixtureTaskXml=$taskXml
$fixturePorts=@(3000,8787,8790); $fixtureAddress=$false; $fixtureProcesses=@()
$fixtureQueryFails=$false; $fixtureProcessFails=$false; $fixtureAddressFails=$false
$fixtureHealthFails=$false; $fixtureRevision='candidate'; $fixtureTransitions=@(); $fixtureInspectorCalls=0
$fixtureState=@{schemaDigest='schema';identityDigest='identity';fleetDigest='fleet';tasksDigest='tasks';pcTasksDigest='pc-tasks';compassDigest='compass';privateAddressAssigned=$false}
function Start-Sleep { param($Seconds) }
function Get-ScheduledTask {param($TaskName) return [pscustomobject]@{State=$fixtureTaskState}}
function Export-ScheduledTask {param($TaskName) return $fixtureTaskXml}
function Get-CimInstance {
  [CmdletBinding()]param($ClassName,$OperationTimeoutSec,$Filter)
  if($OperationTimeoutSec -ne 15){throw 'process-timeout-missing'}
  if($fixtureProcessFails){throw 'SECRET_PROCESS_ERROR'}
  if($Filter -eq "Name='adb.exe'"){return $fixtureServers}
  return $fixtureProcesses
}
function Get-NetTCPConnection {
  [CmdletBinding()]param($State,$LocalPort)
  if($fixtureQueryFails){throw 'SECRET_LISTENER_ERROR'}
  if($LocalPort -eq 5037){return $fixtureListener}
  return @($fixturePorts | ForEach-Object {[pscustomobject]@{LocalPort=$_;OwningProcess=2}})
}
function Inspect-State {
  param($operation)
  if($fixtureAddressFails){throw 'state'}
  $script:fixtureInspectorCalls++
  if($fixtureTransitions.Count){
    $script:fixtureAddress=$fixtureTransitions[0]
    if($fixtureTransitions.Count -gt 1){$script:fixtureTransitions=@($fixtureTransitions | Select-Object -Skip 1)}else{$script:fixtureTransitions=@()}
    if($fixtureAddress){$script:fixturePorts=@(3000,8787,8790,8792)}
  }
  $result=@{}; foreach($key in $fixtureState.Keys){$result[$key]=$fixtureState[$key]}
  $result.privateAddressAssigned=$fixtureAddress
  return [pscustomobject]$result
}
$fixtureJob=$false; $fixtureOldCalls=0; $fixtureProbe=$true; $fixtureProtected=0
function Get-OwnedTree {param($root,$requireHealthy,$requiredPorts,$preserveAdb=$false)
  if($preserveAdb){$script:fixtureProtected++;if($fixtureSwap){$fixtureServer.CreationDate=$fixtureServer.CreationDate.AddSeconds(1)};if($fixtureJob){throw 'adb-stop-scope'}}
  return @([pscustomobject]@{ProcessId=2})}
function Invoke-RestMethod {
  [CmdletBinding()]param($Uri,$TimeoutSec,$MaximumRedirection)
  if($fixtureHealthFails){throw 'health'}
  if($Uri -eq 'http://127.0.0.1:8787/health'){return @{ok=$true;runtimeRevision=$fixtureRevision;service='jarvis-broker'}}
  if($Uri -eq 'http://127.0.0.1:8790/health/adb-existing' -and $MaximumRedirection -eq 0){return @{ok=$true;service='jarvis-remote-gateway';existingAdb=$fixtureProbe}}
  if($Uri -eq 'http://127.0.0.1:8790/health'){$script:fixtureOldCalls++;return @{ok=$true;service='jarvis-remote-gateway'}}
  if($Uri -eq 'http://127.0.0.1:3000/api/health'){return @{status='ok'}}
  throw 'unexpected-health-uri'
}
function Assert-Refused([scriptblock]$action,[string]$label) {
  $refused=$false
  try{& $action | Out-Null}catch{$refused=$true}
  if(-not $refused){throw ('UNSAFE_ACCEPTANCE_'+$label)}
}
# Regression uses actual old Wait-Health: it rejects verified core health while the configured LAN is absent.
try{$ready=Wait-Health 'candidate'}catch{throw 'OFFLINE_CORE_ACTIVATION_REJECTED'}
if($ready.privateIngressReady -or -not $ready.coreServicesReady -or $ready.activationState -ne 'network-waiting'){throw 'degraded-receipt'}
$fixtureAddress=$true; $fixturePorts=@(3000,8787,8790)
Assert-Refused {Wait-Health 'candidate'} 'present-address-requires-four'
$fixturePorts=@(3000,8787,8790,8792)
$ready=Wait-Health 'candidate'
if(-not $ready.privateIngressReady -or $ready.activationState -ne 'ready'){throw 'full-ready-receipt'}
$identity=@{User=@{Value='fixture-owner'}}
$current=[pscustomobject]@{environment=[pscustomobject]@{JARVIS_ADB_PATH='C:\adb\adb.exe';ADB_SERVER_SOCKET=''}}
$fixtureListener=[pscustomobject]@{LocalAddress='127.0.0.1';OwningProcess=7}
$fixtureServer=[pscustomobject]@{Name='adb.exe';ProcessId=7;ExecutablePath='C:\adb\adb.exe';CreationDate=[datetime]::UtcNow}
$fixtureServers=@($fixtureServer); $fixtureSwap=$false; $fixtureOwner='fixture-owner'
function Assert-AdbOutsideJobs {param($process) if($process.ProcessId -ne 7){throw 'unverified'}}
function Invoke-CimMethod {
  [CmdletBinding()]param($InputObject,$MethodName,$OperationTimeoutSec)
  return [pscustomobject]@{ReturnValue=0;Sid=$fixtureOwner}
}
$fixtureOldCalls=0
$pin=Get-ExistingAdbIdentity
$ready=Wait-Health 'candidate' -RequireExistingAdb -ExpectedAdb $pin
if(-not $ready.serviceRecoveryVerified -or $fixtureProtected -ne 1){throw 'adb-proof-not-required'}
$fixtureJob=$true; Assert-Refused {Wait-Health 'candidate' -RequireExistingAdb -ExpectedAdb $pin} 'adb-entered-job';$fixtureJob=$false
$fixtureProbe=$false; Assert-Refused {Wait-Health 'candidate' -RequireExistingAdb -ExpectedAdb $pin} 'adb-missing';$fixtureProbe=$true
$current.environment.JARVIS_ADB_PATH=$fixtureServer.ExecutablePath='C:\adb\notadb.exe'
Assert-Refused {Get-ExistingAdbIdentity} 'unexpected-adb-basename'
$current.environment.JARVIS_ADB_PATH=$fixtureServer.ExecutablePath='C:\adb\adb.exe'
$fixtureOwner='foreign'; Assert-Refused {Get-ExistingAdbIdentity} 'foreign-adb';$fixtureOwner='fixture-owner'
$fixtureServers=@(); Assert-Refused {Get-ExistingAdbIdentity} 'missing-adb'; $fixtureServers=@($fixtureServer)
$fixtureListener.OwningProcess=4; Assert-Refused {Get-ExistingAdbIdentity} 'foreign-listener'; $fixtureListener.OwningProcess=7
$fixtureServer.ExecutablePath='C:\other\adb.exe'; Assert-Refused {Get-ExistingAdbIdentity} 'wrong-image';$fixtureServer.ExecutablePath='C:\adb\adb.exe'
$current.environment.ADB_SERVER_SOCKET='tcp:other'; Assert-Refused {Get-ExistingAdbIdentity} 'override'; $current.environment.ADB_SERVER_SOCKET=''
$fixtureSwap=$true; Assert-Refused {Wait-Health 'candidate' -RequireExistingAdb -ExpectedAdb $pin} 'adb-replaced-during-verification'
if($fixtureOldCalls -ne 0){throw 'adb-auto-start-fallback'}
$fixtureAddress=$false; $fixturePorts=@(3000,8787,8790); $fixtureTransitions=@($false,$true)
$ready=Wait-Health 'candidate'
if(-not $ready.privateIngressReady){throw 'address-return-was-misclassified'}
$fixtureAddressFails=$true; Assert-Refused {Wait-Health 'candidate'} 'address-query-fails'; $fixtureAddressFails=$false
$fixtureHealthFails=$true; Assert-Refused {Wait-Health 'candidate'} 'health-fails'; $fixtureHealthFails=$false
$fixtureRevision='wrong'; Assert-Refused {Wait-Health 'candidate'} 'revision-mismatch'; $fixtureRevision='candidate'

if(-not (Get-Command Assert-StoppedInstallation -ErrorAction SilentlyContinue)){throw 'stopped-baseline-guard-missing'}
$fixtureTaskState='Ready'; $fixturePorts=@(); $fixtureProcesses=@()
Assert-StoppedInstallation
$fixtureTaskState='Running'; Assert-Refused {Assert-StoppedInstallation} 'running-task'; $fixtureTaskState='Ready'
$fixtureTaskXml='changed'; Assert-Refused {Assert-StoppedInstallation} 'task-xml-race'; $fixtureTaskXml=$taskXml
$fixturePorts=@(8792); Assert-Refused {Assert-StoppedInstallation} 'busy-port'; $fixturePorts=@()
$fixtureQueryFails=$true; Assert-Refused {Assert-StoppedInstallation} 'listener-query-fails'; $fixtureQueryFails=$false
$fixtureProcessFails=$true; Assert-Refused {Assert-StoppedInstallation} 'process-query-fails'; $fixtureProcessFails=$false
foreach($command in @('node C:\fixture\JARVIS\releases\old\scripts\jarvis-broker.ts','node C:\elsewhere\jarvis-remote-host.mjs','powershell C:\fixture\JARVIS\production\launch-current.ps1')){
  $fixtureProcesses=@([pscustomobject]@{Name='node.exe';CommandLine=$command})
  Assert-Refused {Assert-StoppedInstallation} 'orphan-or-other-release'
}
$fixtureProcesses=@([pscustomobject]@{Name='node.exe';CommandLine=$null})
Assert-Refused {Assert-StoppedInstallation} 'hidden-node-command'
$fixtureProcesses=@([pscustomobject]@{Name='node.exe';CommandLine='node C:\unrelated\independent-app.mjs'})
Assert-StoppedInstallation
$fixtureProcesses=@()
$before=[pscustomobject]$fixtureState; $after=[pscustomobject]($fixtureState.Clone())
Assert-State-Preserved $before $after
foreach($field in @('schemaDigest','identityDigest','fleetDigest','tasksDigest','pcTasksDigest','compassDigest')){
  $changed=$fixtureState.Clone(); $changed[$field]='changed'
  Assert-Refused {Assert-State-Preserved $before ([pscustomobject]$changed)} ('digest-'+$field)
}
$temporary=Join-Path ([IO.Path]::GetTempPath()) ('goriq-stopped-fixture-'+[guid]::NewGuid().ToString('N'))
$null=New-Item -ItemType Directory -Path $temporary
try{
  $configPath=Join-Path $temporary 'config.bin'; $launcherPath=Join-Path $temporary 'launcher.bin'
  $configBytes=[byte[]]@(1,2,3); $launcherBytes=[byte[]]@(4,5,6)
  [IO.File]::WriteAllBytes($configPath,$configBytes); [IO.File]::WriteAllBytes($launcherPath,$launcherBytes)
  Assert-StoppedRollback
  [IO.File]::WriteAllBytes($configPath,[byte[]]@(9))
  Assert-Refused {Assert-StoppedRollback} 'rollback-pointer-mismatch'
  [IO.File]::WriteAllBytes($configPath,$configBytes)
  $fixtureState.pcTasksDigest='changed'
  Assert-Refused {Assert-StoppedRollback} 'rollback-pc-task-change'
}finally{Remove-Item -LiteralPath $temporary -Recurse -Force}
# Use the actual active-tree verifier; stopped-baseline mocks must not hide
# listener-free orphan/old-supervisor races during candidate health verification.
Remove-Item Function:\Get-OwnedTree
$definition=$ast.Find({param($n) $n -is [Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -eq 'Get-OwnedTree'},$true)
Invoke-Expression $definition.Extent.Text
$identity=@{User=@{Value='fixture-owner'}}
$launcherPath='C:\fixture\JARVIS\production\launch-current.ps1'; $compat='C:\fixture\compat.ps1'
$fixtureOwner='fixture-owner'
function Invoke-CimMethod {
  [CmdletBinding()]param($InputObject,$MethodName,$OperationTimeoutSec)
  if($MethodName -ne 'GetOwnerSid' -or $OperationTimeoutSec -ne 15){throw 'owner-query-shape'}
  return @{ReturnValue=0;Sid=$fixtureOwner}
}
$fixtureTaskState='Running'; $fixturePorts=@(3000,8787,8790)
$active=@(
  [pscustomobject]@{ProcessId=1;ParentProcessId=3;Name='node.exe';CommandLine='node '+$releaseRoot+'\scripts\jarvis-remote-host.mjs'},
  [pscustomobject]@{ProcessId=2;ParentProcessId=1;Name='node.exe';CommandLine='node '+$releaseRoot+'\scripts\jarvis-broker.ts'},
  [pscustomobject]@{ProcessId=3;ParentProcessId=0;Name='powershell.exe';CommandLine='powershell '+$launcherPath})
$fixtureProcesses=$active
if(@(Get-OwnedTree $releaseRoot $true @(3000,8787,8790)).Count -ne 2){throw 'owned-tree-or-launcher-rejected'}
foreach($command in @('node C:\fixture\JARVIS\releases\old\scripts\jarvis-remote-host.mjs','node C:\elsewhere\jarvis-broker.ts','powershell C:\fixture\JARVIS\production\launch-current.ps1')){
  $fixtureProcesses=@($active)+@([pscustomobject]@{ProcessId=99;ParentProcessId=0;Name='node.exe';CommandLine=$command})
  Assert-Refused {Get-OwnedTree $releaseRoot $true @(3000,8787,8790)} 'candidate-unowned-installation'
}
$fixtureProcesses=@($active)+@([pscustomobject]@{ProcessId=99;ParentProcessId=0;Name='node.exe';CommandLine=$null})
Assert-Refused {Get-OwnedTree $releaseRoot $true @(3000,8787,8790)} 'candidate-hidden-node'
$fixtureProcesses=$active; $fixtureOwner='other-owner'
Assert-Refused {Get-OwnedTree $releaseRoot $true @(3000,8787,8790)} 'candidate-owner'
$fixtureOwner='fixture-owner'; $fixtureQueryFails=$true
Assert-Refused {Get-OwnedTree $releaseRoot $true @(3000,8787,8790)} 'candidate-listener-query'
$fixtureQueryFails=$false; $fixtureProcessFails=$true
Assert-Refused {Get-OwnedTree $releaseRoot $true @(3000,8787,8790)} 'candidate-process-query'
$fixtureProcessFails=$false

Write-Output 'Stopped baseline and degraded activation fixtures PASS'
