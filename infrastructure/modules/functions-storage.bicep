param location string
param product string
param target string
param version string
param tags object
param storageSku string
param vnetId string
param privateEndpointSubnetId string
param tfsPrincipalId string
param functionsPrincipalId string

var storageSubresources = [
  'queue'
  'blob'
]

var queueContributorRole = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '974c5e8b-45b9-4653-ba55-5f855dd0fb88')
var queueProcessorRole = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '8a0f0c08-91a1-4084-bc3d-661d67233fed')
var blobOwnerRole = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'b7e6dc6d-f1e8-4753-8033-0f276bb0955b')

resource storageAccount 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: 'stukef${product}fn${target}${version}'
  location: location
  kind: 'StorageV2'
  sku: {
    name: storageSku
  }
  tags: tags
  properties: {
    publicNetworkAccess: 'Disabled'
    allowBlobPublicAccess: false
    minimumTlsVersion: 'TLS1_2'
    supportsHttpsTrafficOnly: true
  }
}

resource queueService 'Microsoft.Storage/storageAccounts/queueServices@2023-05-01' existing = {
  parent: storageAccount
  name: 'default'
}

resource giftRequestsQueue 'Microsoft.Storage/storageAccounts/queueServices/queues@2023-05-01' = {
  parent: queueService
  name: 'gift-requests'
}

resource tfsQueueContributor 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: storageAccount
  name: guid(storageAccount.id, tfsPrincipalId, queueContributorRole)
  properties: {
    principalId: tfsPrincipalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: queueContributorRole
  }
}

resource functionsStorageRoles 'Microsoft.Authorization/roleAssignments@2022-04-01' = [for role in [queueProcessorRole, blobOwnerRole, queueContributorRole]: {
  scope: storageAccount
  name: guid(storageAccount.id, functionsPrincipalId, role)
  properties: {
    principalId: functionsPrincipalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: role
  }
}]

resource storagePrivateEndpoints 'Microsoft.Network/privateEndpoints@2024-10-01' = [for subresource in storageSubresources: {
  name: 'pep-${product}-${target}-${version}-st-${subresource}'
  location: location
  tags: tags
  properties: {
    subnet: {
      id: privateEndpointSubnetId
    }
    privateLinkServiceConnections: [
      {
        name: 'pep-${product}-${target}-${version}-st-${subresource}'
        properties: {
          privateLinkServiceId: storageAccount.id
          groupIds: [
            subresource
          ]
        }
      }
    ]
  }
}]

resource storageDnsZones 'Microsoft.Network/privateDnsZones@2024-06-01' = [for subresource in storageSubresources: {
  name: 'privatelink.${subresource}.core.windows.net'
  location: 'global'
  tags: tags
}]

resource storageDnsLinks 'Microsoft.Network/privateDnsZones/virtualNetworkLinks@2024-06-01' = [for (subresource, i) in storageSubresources: {
  parent: storageDnsZones[i]
  name: 'dns-link-${product}-${target}-${version}-st-${subresource}'
  location: 'global'
  tags: tags
  properties: {
    registrationEnabled: false
    virtualNetwork: {
      id: vnetId
    }
  }
}]

resource storageDnsZoneGroups 'Microsoft.Network/privateEndpoints/privateDnsZoneGroups@2024-10-01' = [for (subresource, i) in storageSubresources: {
  parent: storagePrivateEndpoints[i]
  name: '${subresource}-PrivateDnsZoneGroup'
  properties: {
    privateDnsZoneConfigs: [
      {
        name: storageDnsZones[i].name
        properties: {
          privateDnsZoneId: storageDnsZones[i].id
        }
      }
    ]
  }
}]

output accountName string = storageAccount.name
