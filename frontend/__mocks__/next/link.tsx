import React from 'react';

const MockLink = ({ children, href, ...rest }: any) => {
  return <a href={href} {...rest}>{children}</a>;
};

export default MockLink;
