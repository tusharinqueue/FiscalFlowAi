// Higher-order component wrapping a page with GoalsProvider4
import React from 'react'
import { GoalsProvider4 } from '../context/GoalsContext4'

export function withGoalsProvider(Component) {
  function WrappedComponent(props) {
    return (
      <GoalsProvider4>
        <Component {...props} />
      </GoalsProvider4>
    )
  }
  WrappedComponent.displayName = `WithGoalsProvider(${Component.displayName || Component.name || 'Component'})`
  return WrappedComponent
}
