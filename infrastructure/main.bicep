param location string = resourceGroup().location
@minLength(1)
param product string = 'apim'
@minLength(1)
param target string
@minLength(1)
param version string
@minValue(1)
@maxValue(65535)
param tfsApiPort int
@secure()
@minLength(1)
param tfsApiKey string
param storageSku string
param cpu string = '1.0'
param memory string = '2Gi'
@minValue(0)
param minReplicas int = 1
@minValue(1)
param maxReplicas int = 4
@description('App names already in this resource group. Never overwrite a deployed revision with a bootstrap image.')
param existingApps string[]

// Confirm these patterns with the shared APIM infrastructure repository.
var suffix = '${product}-${target}-${version}'
var environmentName = 'cae-${suffix}'
// TODO: APIM shouldn't use DTFS prefix, removing it would require some rebuilding.
var apimName = 'dtfs-${suffix}'
var registryName = 'cr${product}${target}${version}${uniqueString(resourceGroup().id)}'
var insightsName = 'appi-${suffix}'
var vnetName = 'vnet-${suffix}'
var endpointSubnetName = 'snet-pep-${product}-${version}'
var workloads = [
  'tfs'
  'functions'
]
var appNames = [for workload in workloads: 'ca-${product}-${workload}-${target}-${version}']
var tags = {
  environment: target
  product: product
  service: 'tfs'
}
var acrPull = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '7f951dda-4ed3-4680-a7ca-43fe172d538d')
var metricsPublisher = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '3913510d-42f4-4e42-8a64-420c390055eb')

resource sharedEnvironment 'Microsoft.App/managedEnvironments@2025-01-01' existing = {
  name: environmentName
}

resource apim 'Microsoft.ApiManagement/service@2024-05-01' existing = {
  name: apimName
}

resource tfsApiKeyNamedValue 'Microsoft.ApiManagement/service/namedValues@2024-05-01' = {
  parent: apim
  name: 'tfs-api-key'
  properties: {
    displayName: 'tfs-api-key'
    secret: true
    value: tfsApiKey
  }
}

resource registry 'Microsoft.ContainerRegistry/registries@2023-07-01' existing = {
  name: registryName
}

resource insights 'Microsoft.Insights/components@2020-02-02' existing = {
  name: insightsName
}

resource vnet 'Microsoft.Network/virtualNetworks@2024-05-01' existing = {
  name: vnetName
}

resource endpointSubnet 'Microsoft.Network/virtualNetworks/subnets@2024-05-01' existing = {
  parent: vnet
  name: endpointSubnetName
}

resource identities 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = [for workload in workloads: {
  name: 'id-${product}-${workload}-${target}-${version}'
  location: location
  tags: tags
}]

resource registryAccess 'Microsoft.Authorization/roleAssignments@2022-04-01' = [for (workload, i) in workloads: {
  scope: registry
  name: guid(registry.id, identities[i].id, acrPull)
  properties: {
    principalId: identities[i].properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: acrPull
  }
}]

resource functionsTelemetry 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: insights
  name: guid(insights.id, identities[1].id, metricsPublisher)
  properties: {
    principalId: identities[1].properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: metricsPublisher
  }
}

module storage './modules/functions-storage.bicep' = {
  params: {
    location: location
    product: product
    target: target
    version: version
    tags: tags
    storageSku: storageSku
    vnetId: vnet.id
    privateEndpointSubnetId: endpointSubnet.id
    tfsPrincipalId: identities[0].properties.principalId
    functionsPrincipalId: identities[1].properties.principalId
  }
}

var gatewayIps = apim.properties.publicIPAddresses ?? []
var restrictions = map(gatewayIps, (ip, i) => {
  name: 'APIM-${i}'
  action: 'Allow'
  ipAddressRange: '${ip}/32'
})

resource apps 'Microsoft.App/containerApps@2025-07-01' = [for (workload, i) in workloads: if (!contains(existingApps, appNames[i])) {
  name: appNames[i]
  location: location
  kind: workload == 'functions' ? 'functionapp' : null
  tags: tags
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${identities[i].id}': {}
    }
  }
  properties: {
    environmentId: sharedEnvironment.id
    configuration: {
      activeRevisionsMode: workload == 'functions' ? 'Single' : 'Multiple'
      ingress: {
        external: workload == 'tfs'
        transport: 'auto'
        targetPort: 80
        ipSecurityRestrictions: workload == 'functions' ? [] : (empty(restrictions) ? fail('APIM must have a public IP for TFS ingress') : restrictions)
      }
      registries: [
        {
          server: registry.properties.loginServer
          identity: identities[i].id
        }
      ]
    }
    template: {
      containers: [
        {
          name: appNames[i]
          image: 'mcr.microsoft.com/azuredocs/containerapps-helloworld:latest'
          env: workload == 'functions' ? [
            {
              name: 'AzureWebJobsStorage__accountName'
              value: storage.outputs.accountName
            }
            {
              name: 'AzureWebJobsStorage__credential'
              value: 'managedidentity'
            }
            {
              name: 'AzureWebJobsStorage__clientId'
              value: identities[i].properties.clientId
            }
          ] : [
            // {
            //   name: 'ASPNETCORE_URLS'
            //   value: 'http://+:80'
            // }
          ]
          resources: {
            cpu: json(cpu)
            memory: memory
          }
        }
      ]
      scale: {
        minReplicas: workload == 'functions' ? 1 : minReplicas
        maxReplicas: maxReplicas
      }
    }
  }
}]

output deploymentConfig object = {
  registry: registryName
  server: registry.properties.loginServer
  insightsId: insights.id
  apim: apimName
  productId: 'apim-${product}-tfs'
  storage: storage.outputs.accountName
  port: tfsApiPort
  apps: toObject(range(0, length(workloads)), i => workloads[i], i => appNames[i])
  tfsClientId: identities[0].properties.clientId
  functionsClientId: identities[1].properties.clientId
}
