'use strict'
const baseWidget = require('../../src/baseWidget')

class myWidget extends baseWidget() {
  constructor ({ blessed = {}, contrib = {}, screen = {}, grid = {} }) {
    super()
    this.blessed = blessed
    this.contrib = contrib
    this.screen = screen
    this.grid = grid

    this.label = 'Containers Utilization (%)'
    this.widget = this.getWidget()
  }

  init () {
    if (!this.widgetsRepo.has('containers')) {
      return null
    }

    const dockerHook = this.widgetsRepo.get('containers')
    dockerHook.on('containerUtilization', (data) => {
      return this.update(data)
    })
  }

  getWidget () {
    return this.grid.gridObj.set(...this.grid.gridLayout, this.contrib.bar, {
      label: this.label,
      style: this.getWidgetStyle({ fg: 'blue' }),
      border: {
        type: 'line',
        fg: '#00ff00'
      },
      barBgColor: 'cyan',
      barFgColor: 'white',
      barWidth: 6,
      barSpacing: 15,
      xOffset: 3,
      maxHeight: 15,
      labelColor: this.getWidgetStyle().fg
    })
  }

  update (data) {
    if (!data || (typeof data !== 'object')) {
      return
    }

    // Memory can be available before Docker provides a previous CPU sample.
    const cpu = data.cpu_stats || {}
    const previous = data.precpu_stats || {}
    const currentUsage = cpu.cpu_usage && cpu.cpu_usage.total_usage
    const previousUsage = previous.cpu_usage && previous.cpu_usage.total_usage
    const systemUsageDelta = cpu.system_cpu_usage - previous.system_cpu_usage
    let cpuUsagePercent = 0
    if (Number.isFinite(previous.system_cpu_usage) && Number.isFinite(cpu.system_cpu_usage) &&
      Number.isFinite(currentUsage) && Number.isFinite(previousUsage) &&
      systemUsageDelta > 0 && currentUsage > previousUsage) {
      const perCpu = cpu.cpu_usage.percpu_usage
      const cpuCount = cpu.online_cpus || (Array.isArray(perCpu) && perCpu.length) || 1
      cpuUsagePercent = (currentUsage - previousUsage) / systemUsageDelta * cpuCount * 100
    }

    const memory = data.memory_stats || {}
    let memUsagePercent = 0
    if (Number.isFinite(memory.usage) && memory.limit > 0) {
      memUsagePercent = memory.usage / memory.limit * 100
    }

    this.widget.setData({
      titles: ['CPU', 'Memory'],
      data: [
        Math.round(cpuUsagePercent),
        Math.round(memUsagePercent)
      ]
    })

    this.screen.render()
  }
}

module.exports = myWidget
