param apimName string
@minLength(1)
param apiId string = 'tfs'
param productId string
param serviceUrl string
@secure()
@description('APIM policy REST request body, including properties.format and properties.value.')
param policy object

resource apim 'Microsoft.ApiManagement/service@2024-05-01' existing = {
  name: apimName
}

resource api 'Microsoft.ApiManagement/service/apis@2024-05-01' = {
  parent: apim
  name: apiId
  properties: {
    displayName: 'TFS API Specification'
    path: 'tfs'
    protocols: [
      'https'
    ]
    subscriptionRequired: true
    serviceUrl: serviceUrl
    format: 'openapi+json-link'
    value: '${serviceUrl}/openapi/json'
  }
}

resource apiPolicy 'Microsoft.ApiManagement/service/apis/policies@2024-05-01' = {
  parent: api
  name: 'policy'
  properties: {
    format: policy.properties.format
    value: policy.properties.value
  }
}

resource product 'Microsoft.ApiManagement/service/products@2024-05-01' = {
  parent: apim
  name: productId
  properties: {
    displayName: productId
    description: 'TFS API Specification'
    state: 'published'
    approvalRequired: true
    subscriptionRequired: true
  }
}

resource productApi 'Microsoft.ApiManagement/service/products/apis@2024-05-01' = {
  parent: product
  name: api.name
  dependsOn: [
    apiPolicy
  ]
}
