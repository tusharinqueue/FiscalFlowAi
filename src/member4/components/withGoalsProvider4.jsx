// Ye Higher-Order Component (HOC) kisi bhi page ko GoalsProvider4 mein wrap karta hai
// Isse agar koi page directly render ho tab bhi usko GoalsContext4 mil jata hai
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
