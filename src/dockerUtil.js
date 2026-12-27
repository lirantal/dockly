'use strict'

const DockerLib = require('dockerode')

class Util {
  constructor (config) {
    if (typeof config !== 'object') {
      throw new Error('Error: docker connection string is faulty, please review command line arguments.')
    }

    // If a socketPath was explicitly specified, attempt connection based on it
    const dockerlibConfig = {}

    if (config.socketPath) { dockerlibConfig.socketPath = config.socketPath }
    if (config.host) { dockerlibConfig.host = config.host }
    if (config.port) { dockerlibConfig.port = config.port }
    if (config.protocol) { dockerlibConfig.protocol = config.protocol }

    this.dockerCon = new DockerLib(dockerlibConfig)

    if (config.containerFilters) {
      this.containerFilters = JSON.stringify(config.containerFilters.split('&').reduce((carry, filter) => {
        const separator = filter.indexOf('=')
        if (separator === -1) {
          throw new Error('Invalid container filter: expected key=value')
        }
        const key = filter.slice(0, separator)
        carry[key] = filter.slice(separator + 1).split(',')
        return carry
      }, {}))
    } else {
      this.containerFilters = ''
    }
  }

  ping (cb) {
    this.dockerCon.ping(function (err, data) {
      if (err) {
        return cb(err, {})
      }

      return cb(null, data)
    })
  }

  listImages (cb) {
    this.dockerCon.listImages(function (err, images) {
      if (err) {
        return cb(err, {})
      }

      if (images) {
        return cb(null, images)
      }
    })
  }

  systemDf (cb) {
    this.dockerCon.df((err, data) => {
      if (err) {
        return cb(err, {})
      }

      return cb(data)
    })
  }

  listContainers (cb) {
    this.dockerCon.listContainers({
      'all': true,
      'filters': this.containerFilters
    }, function (err, containers) {
      if (err) {
        return cb(err, {})
      }

      return cb(null, containers)
    })
  }

  listServices (cb) {
    this.dockerCon.listServices({ 'all': true }, function (err, containers) {
      if (err) {
        return cb(err, {})
      }

      return cb(null, containers)
    })
  }

  stopAllContainers (cb) {
    this.listContainers((err, containers) => {
      if (err) {
        return cb(err, {})
      }

      containers.forEach((containerInfo) => {
        this.stopContainer(containerInfo.Id, cb)
      })
    })
  }

  removeAllContainers (cb) {
    this.listContainers((err, containers) => {
      if (err) {
        return cb(err, {})
      }

      containers.forEach((containerInfo) => {
        this.removeContainer(containerInfo.Id, cb)
      })
    })
  }

  removeAllImages (cb) {
    this.listImages((err, images) => {
      if (err) {
        return cb(err, {})
      }

      images.forEach((imageInfo) => {
        this.removeImage(imageInfo.Id, cb)
      })
    })
  }

  getInfo (cb) {
    const host = {}
    this.dockerCon.info((err, data) => {
      if (err) {
        return cb(null)
      }

      if (!data || (typeof data !== 'object')) {
        return cb(host)
      }

      host.Containers = data.Containers
      host.ContainersRunning = data.ContainersRunning
      host.ContainersPaused = data.ContainersPaused
      host.ContainersStopped = data.ContainersStopped
      host.Images = data.Images

      host.OperatingSystem = data.OperatingSystem
      host.Architecture = data.Architecture
      host.MemTotal = data.MemTotal
      host.Host = data.Name
      host.ServerVersion = data.ServerVersion

      this.dockerCon.version(function (vErr, vData) {
        host.ApiVersion = vData && vData.ApiVersion ? vData.ApiVersion : ''

        cb(host)
      })
    })
  }

  getContainer (containerId, cb) {
    const container = this.dockerCon.getContainer(containerId)
    return container.inspect(cb)
  }

  getService (serviceId, cb) {
    const service = this.dockerCon.getService(serviceId)
    return service.inspect(cb)
  }

  getImage (imageId, cb) {
    const image = this.dockerCon.getImage(imageId)
    image.inspect(cb)
  }

  restartContainer (containerId, cb) {
    const container = this.dockerCon.getContainer(containerId)
    container.restart(cb)
  }

  stopContainer (containerId, cb) {
    const container = this.dockerCon.getContainer(containerId)
    container.stop(cb)
  }

  removeContainer (containerId, cb) {
    const container = this.dockerCon.getContainer(containerId)
    container.remove({
      force: true
    }, cb)
  }

  removeImage (imageId, cb) {
    const image = this.dockerCon.getImage(imageId)
    image.remove({
      force: true
    }, cb)
  }

  getContainerStats (containerId, cb) {
    if (!containerId) {
      return cb(null)
    }

    const container = this.dockerCon.getContainer(containerId)
    container.stats({ stream: false }, function (err, stream) {
      if (err) {
        return cb(null)
      }
      return cb(stream)
    })
  }

  getContainerLogs (containerId, cb) {
    const container = this.dockerCon.getContainer(containerId)
    return container.logs({
      follow: true,
      stdout: true,
      stderr: true,
      details: false,
      tail: 50,
      timestamps: true
    }, cb)
  }

  getServiceLogs (serviceId, cb) {
    const service = this.dockerCon.getService(serviceId)
    return service.logs({
      follow: true,
      stdout: true,
      stderr: true,
      details: false,
      tail: 50,
      timestamps: true
    }, cb)
  }
}

module.exports = Util
